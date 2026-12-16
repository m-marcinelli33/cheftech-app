// Modern Monsu - one-time seeding of public.recipe_discovery_index
//
// Searches each dish in the Discover menu ONCE with Serper (free trial credits),
// keeps only real single-recipe pages, and stores metadata only:
// title, URL, site name, main component, keywords. Never recipe text.
//
// Usage (from the project folder):
//   node scripts/seed-discovery-index.mjs            -> dry run, no credits used
//   node scripts/seed-discovery-index.mjs --go       -> real run, about 80 credits
//
// Safety: hard cap of 85 searches; dishes that already have 3+ indexed
// recipes are skipped, so re-running is safe.
// Filter rules mirror lib/recipe-eligibility.ts - keep them in sync.

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const HARD_CAP = 85;
// Recipe-focused sites whose individual pages are single recipes.
// Restricting the query to them makes Google return real recipes
// instead of collections and videos. One search = one credit either way.
const RECIPE_SITES = [
  "allrecipes.com",
  "seriouseats.com",
  "simplyrecipes.com",
  "recipetineats.com",
  "bonappetit.com",
  "foodnetwork.com",
  "food52.com",
  "budgetbytes.com",
];
const USE_SITES = process.argv.includes("--sites");
const GO = process.argv.includes("--go");
const DEBUG = process.argv.includes("--debug");
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).replace(/_/g, " ").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean) : null;

// ---- environment (.env.local, no extra packages) ----
const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "SERPER_API_KEY"]) {
  if (!env[key]) { console.error("Missing " + key + " in .env.local - stopping."); process.exit(1); }
}

// ---- dishes: family label -> dishes (matches lib/main-components.ts) ----
const families = {
  Beef: ["Steak", "Ground Beef", "Short Ribs", "Beef Roast"],
  Poultry: ["Chicken Breast", "Chicken Thighs", "Whole Chicken", "Turkey"],
  Pork: ["Pork Chops", "Pork Tenderloin", "Pork Shoulder", "Sausage"],
  Seafood: ["Salmon", "Shrimp", "White Fish", "Scallops"],
  Pasta: ["Lasagna", "Spaghetti", "Baked Ziti", "Carbonara"],
  Rice: ["Risotto", "Fried Rice", "Paella", "Rice Pilaf"],
  Grains: ["Polenta", "Quinoa", "Farro", "Couscous"],
  Noodles: ["Ramen", "Pad Thai", "Lo Mein", "Udon"],
  "Leafy Greens": ["Spinach", "Kale", "Swiss Chard", "Cabbage"],
  "Root Vegetables": ["Potatoes", "Carrots", "Beets", "Sweet Potatoes"],
  Squash: ["Butternut Squash", "Zucchini", "Spaghetti Squash", "Acorn Squash"],
  Mushrooms: ["Portobello Mushrooms", "Cremini Mushrooms", "Wild Mushrooms", "Stuffed Mushrooms"],
  Eggs: ["Frittata", "Quiche", "Shakshuka", "Omelet"],
  "Cheese-Forward": ["Mac and Cheese", "Eggplant Parmesan", "Cheese Souffle", "Fondue"],
  Custards: ["Creme Brulee", "Panna Cotta", "Flan", "Bread Pudding"],
  "Yogurt & Cream": ["Labneh", "Tzatziki", "Alfredo Sauce", "Homemade Ricotta"],
  Breads: ["Focaccia", "Sourdough", "Dinner Rolls", "Cornbread"],
  "Savory Bakes": ["Pot Pie", "Calzone", "Savory Galette", "Empanadas"],
  "Pies & Tarts": ["Apple Pie", "Lemon Tart", "Pecan Pie", "Cherry Pie"],
  Cakes: ["Chocolate Cake", "Cheesecake", "Pound Cake", "Carrot Cake"],
};

// ---- filter rules (mirror of lib/recipe-eligibility.ts) ----
const BLOCKED_HOSTS = ["nytimes.com", "youtube.com", "pinterest.com", "facebook.com", "instagram.com", "tiktok.com", "reddit.com"];
const COLLECTION_PATH = /\/(collections?|galler(y|ies)|roundups?|categor(y|ies)|tags?)\//;
const LISTICLE_TITLE = /^\s*\d+\+?\s.*\b(ideas|ways|dishes|meals|dinners)\b/i;

function cleanRecipeTitle(value) {
  let cleaned = value.replace(/\s*(\.\.\.|\u2026)\s*$/, "").trim();
  const withoutSite = cleaned.replace(/\s+[-|\u2013\u2014]\s+[^-|\u2013\u2014]{2,40}$/, "").trim();
  if (withoutSite.length >= 10) cleaned = withoutSite;
  return cleaned.replace(/\s+/g, " ").trim();
}

function rejectReason(url, title) {
  let parsed;
  try { parsed = new URL(url); } catch { return "bad url"; }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "not http";
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (BLOCKED_HOSTS.some((h) => host === h || host.endsWith("." + h))) return "blocked site";
  if (COLLECTION_PATH.test(parsed.pathname.toLowerCase())) return "collection path";
  const cleaned = cleanRecipeTitle(title);
  if (/\brecipes\b/i.test(cleaned)) return "plural recipes in title";
  if (LISTICLE_TITLE.test(cleaned)) return "numbered list title";
  return "";
}

function isRecipePageCandidate(url, title) {
  return rejectReason(url, title) === "";
}

// ---- run ----
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let searches = 0, saved = 0, skipped = 0, empty = 0;
const report = [];

if (USE_SITES) console.log("Query mode: recipe sites only (" + RECIPE_SITES.length + " sites)");
console.log(GO ? "REAL RUN - uses free Serper credits (cap " + HARD_CAP + ")" : "DRY RUN - no credits used. Add --go to run for real.");

for (const [family, dishes] of Object.entries(families)) {
  for (const dish of dishes) {
    const keyword = dish.toLowerCase();
    if (ONLY && !ONLY.includes(keyword)) continue;
    const component = family.toLowerCase();

    const { count, error: countError } = await supabase
      .from("recipe_discovery_index")
      .select("id", { count: "exact", head: true })
      .contains("search_keywords", [keyword]);
    if (countError) { console.error("Index check failed - stopping:", countError.message); process.exit(1); }
    if ((count ?? 0) >= 3) { skipped++; report.push("SKIP  " + dish + " (already " + count + ")"); continue; }

    if (!GO) { report.push("WOULD SEARCH  " + dish + "  [" + family + "]"); continue; }
    if (searches >= HARD_CAP) { report.push("CAP REACHED - stopped before " + dish); break; }

    searches++;
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": env.SERPER_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        q: USE_SITES
          ? dish + " recipe (" + RECIPE_SITES.map((d) => "site:" + d).join(" OR ") + ")"
          : dish + " recipe",
        num: 10,
      }),
    });
    if (!res.ok) { console.error("Serper error " + res.status + " on " + dish + " - stopping."); break; }
    const data = await res.json();

    if (DEBUG) {
      for (const o of data.organic ?? []) {
        const why = typeof o.title === "string" && typeof o.link === "string" ? rejectReason(o.link, o.title) : "missing title/link";
        report.push("   " + (why ? "REJECT [" + why + "] " : "KEEP ") + (o.title ?? "") + "  <" + (o.link ?? "") + ">");
      }
    }

    const seen = new Set();
    const rows = (data.organic ?? [])
      .filter((o) => typeof o.title === "string" && typeof o.link === "string")
      .filter((o) => isRecipePageCandidate(o.link, o.title))
      .filter((o) => (seen.has(o.link) ? false : (seen.add(o.link), true)))
      .slice(0, 6)
      .map((o) => {
        const title = cleanRecipeTitle(o.title);
        return {
          source_url: o.link,
          title,
          normalized_title: title.toLowerCase(),
          source_name: new URL(o.link).hostname.replace(/^www\./, ""),
          main_component: component,
          search_keywords: [keyword, component],
          provenance: "serper",
          review_status: "unreviewed",
        };
      });

    if (rows.length === 0) { empty++; report.push("NONE  " + dish + " (only collections/videos)"); }
    else {
      const { error } = await supabase
        .from("recipe_discovery_index")
        .upsert(rows, { onConflict: "source_url", ignoreDuplicates: true });
      if (error) { console.error("Save failed on " + dish + " - stopping:", error.message); break; }
      saved += rows.length;
      report.push("OK    " + dish + " -> " + rows.length);
    }
    console.log("[" + searches + "] " + dish + ": " + rows.length + " kept");
    await sleep(400);
  }
}

const summary = [
  "",
  ...report,
  "",
  (GO ? "Searches used: " + searches : "Searches that would be used: " + report.filter((l) => l.startsWith("WOULD")).length),
  "Rows offered to index: " + saved + " (duplicates ignored by the database)",
  "Skipped (already seeded): " + skipped,
  "Dishes with no single-recipe pages: " + empty,
].join("\n");
console.log(summary);
