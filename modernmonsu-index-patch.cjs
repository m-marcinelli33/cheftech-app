const fs = require("fs");

const file = "app/api/search-recipes/route.ts";
const backup = file + ".pre-indexing.bak";

let anchor = `    return NextResponse.json({
      success: true,
      query,
      results,
    });`;

const insertion = `    // Index eligible public-source metadata without affecting search.
    if (indexingClient) {
      try {
        const seen = new Set<string>();

        const rows = rawResults
          .filter((item) => {
            if (!item.title || !item.source || !item.url) return false;
            if (seen.has(item.url)) return false;
            seen.add(item.url);
            return true;
          })
          .map((item) => ({
            source_url: item.url,
            title: item.title,
            normalized_title: item.title.toLowerCase().trim(),
            source_name: item.source,
            search_keywords: query.toLowerCase().trim(),
            provenance: "serper",
            review_status: "unreviewed",
          }));

        if (rows.length > 0) {
          const { error: indexingError } = await indexingClient
            .from("recipe_discovery_index")
            .upsert(rows, {
              onConflict: "source_url",
              ignoreDuplicates: true,
            });

          if (indexingError) {
            console.error("Recipe indexing failed:", indexingError);
          }
        }
      } catch (indexingError) {
        console.error("Recipe indexing failed:", indexingError);
      }
    }

`;

if (!fs.existsSync(file)) {
  throw new Error("Source file missing.");
}

const original = fs.readFileSync(file, "utf8");
anchor = anchor.replace(/\n/g, original.includes("\r\n") ? "\r\n" : "\n");

if (!original.includes("const indexingClient")) {
  throw new Error("Indexing client missing. No changes made.");
}

if (original.includes("// Index eligible public-source metadata")) {
  throw new Error("Indexing already present. No changes made.");
}

if (original.split(anchor).length !== 2) {
  throw new Error("Expected response anchor not unique. No changes made.");
}

fs.copyFileSync(file, backup);

try {
  const updated = original.replace(anchor, insertion + anchor);
  fs.writeFileSync(file, updated, "utf8");

  if (!fs.readFileSync(file, "utf8").includes(insertion)) {
    throw new Error("Post-write verification failed.");
  }

  console.log("PASS: Automatic indexing code inserted.");
  console.log("PASS: Original file backed up.");
  console.log("PASS: Existing response preserved.");
  console.log("NEXT: TypeScript and production build verification.");
} catch (error) {
  fs.copyFileSync(backup, file);
  throw error;
}
