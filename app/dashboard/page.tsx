import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Recipe = {
  id: string;
  title: string | null;
  description: string | null;
  status: string | null;
  image_url: string | null;
  created_at?: string | null;
};

function getStatusLabel(status: string | null) {
  if (status === "in_progress") {
    return "In Progress";
  }

  if (status === "perfected") {
    return "Perfected";
  }

  return "Future Dish";
}

function getStatusStyles(status: string | null) {
  if (status === "in_progress") {
    return {
      badge:
        "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",
      dot: "bg-yellow-400",
    };
  }

  if (status === "perfected") {
    return {
      badge:
        "border-green-500/30 bg-green-500/10 text-green-300",
      dot: "bg-green-400",
    };
  }

  return {
    badge:
      "border-blue-500/30 bg-blue-500/10 text-blue-300",
    dot: "bg-blue-400",
  };
}

function PipelineCard({
  label,
  value,
  description,
  href,
  accentClass,
  icon,
}: {
  label: string;
  value: number;
  description: string;
  href: string;
  accentClass: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 p-6 transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-zinc-900"
    >
      <div
        className={`absolute inset-x-0 top-0 h-px ${accentClass}`}
      />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-zinc-400">
            {label}
          </p>

          <p className="mt-3 text-5xl font-bold tracking-tight text-white">
            {value}
          </p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-2xl">
          {icon}
        </div>
      </div>

      <p className="mt-5 text-sm leading-6 text-zinc-500">
        {description}
      </p>

      <p className="mt-5 text-sm font-semibold text-orange-400 opacity-80 transition group-hover:opacity-100">
        View in Recipe Lab â†’
      </p>
    </Link>
  );
}

function RecipeCard({
  recipe,
}: {
  recipe: Recipe;
}) {
  const styles = getStatusStyles(
    recipe.status
  );

  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="group overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 transition duration-300 hover:-translate-y-1 hover:border-orange-500/60"
    >
      <div className="relative h-52 overflow-hidden bg-gradient-to-br from-orange-950/40 via-zinc-900 to-black">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.title || "Recipe"}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-6xl opacity-30">
              ðŸ½ï¸
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

        <div
          className={`absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md ${styles.badge}`}
        >
          <span
            className={`h-2 w-2 rounded-full ${styles.dot}`}
          />

          {getStatusLabel(
            recipe.status
          )}
        </div>
      </div>

      <div className="p-6">
        <h3 className="line-clamp-2 text-xl font-bold text-white">
          {recipe.title ||
            "Untitled Recipe"}
        </h3>

        <p className="mt-3 line-clamp-3 min-h-[72px] text-sm leading-6 text-zinc-400">
          {recipe.description ||
            "No description provided yet."}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
          <span className="text-sm font-semibold text-orange-400">
            Open Recipe
          </span>

          <span className="text-lg text-orange-400 transition-transform group-hover:translate-x-1">
            â†’
          </span>
        </div>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const [
    recipeResult,
    sessionResult,
  ] = await Promise.all([
    supabase
      .from("recipes")
      .select(
        "id, title, description, status, image_url, created_at"
      )
      .order("created_at", {
        ascending: false,
      }),

    supabase
      .from("cook_sessions")
      .select("id"),
  ]);

  const recipes =
    (recipeResult.data as Recipe[] | null) ??
    [];

  const totalSessions =
    sessionResult.data?.length ?? 0;

  const futureRecipes =
    recipes.filter(
      (recipe) =>
        recipe.status === "future"
    );

  const inProgressRecipes =
    recipes.filter(
      (recipe) =>
        recipe.status ===
        "in_progress"
    );

  const perfectedRecipes =
    recipes.filter(
      (recipe) =>
        recipe.status ===
        "perfected"
    );

  const recentRecipes =
    recipes.slice(0, 3);

  const featuredRecipe =
    inProgressRecipes[0] ??
    futureRecipes[0] ??
    recipes[0] ??
    null;

  return (
    <main className="min-h-screen text-white">
      <section className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-10">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-orange-950/50 via-zinc-950 to-black">
          {featuredRecipe?.image_url && (
            <>
              <img
                src={
                  featuredRecipe.image_url
                }
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-20"
              />

              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/50" />
            </>
          )}

          <div className="relative grid gap-10 p-7 md:p-12 lg:grid-cols-[1.4fr_0.6fr] lg:p-16">
            <div className="max-w-4xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-orange-300">
                <span className="h-2 w-2 rounded-full bg-orange-400" />
                Culinary Development
              </div>

              <h1 className="text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl lg:text-8xl">
                Build dishes
                <span className="block text-orange-400">
                  worth repeating.
                </span>
              </h1>

              <p className="mt-7 max-w-2xl text-lg leading-8 text-zinc-300 md:text-xl">
                Capture recipes, put them
                through real cook sessions,
                and turn every lesson into a
                better final dish.
              </p>

              <div className="mt-9 grid gap-3 sm:grid-cols-3">
                <Link
                  href="/import-url"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-4 font-bold text-white transition hover:bg-orange-400"
                >
                  <span>ðŸ”—</span>
                  Import URL
                </Link>

                <Link
                  href="/import-photo"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-500/30 bg-orange-500/10 px-5 py-4 font-bold text-orange-300 transition hover:bg-orange-500/20"
                >
                  <span>ðŸ“¸</span>
                  Import Photos
                </Link>

                <Link
                  href="/recipes/new"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 font-bold text-white transition hover:bg-white/10"
                >
                  <span>âœï¸</span>
                  Create Manually
                </Link>
              </div>

              <Link
                href="/recipes"
                className="mt-5 inline-flex font-semibold text-zinc-400 transition hover:text-white"
              >
                Open Recipe Lab â†’
              </Link>
            </div>

            <div className="flex items-end">
              <div className="w-full rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">
                  Lab Overview
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-4xl font-bold text-white">
                      {recipes.length}
                    </p>

                    <p className="mt-1 text-sm text-zinc-500">
                      Total recipes
                    </p>
                  </div>

                  <div>
                    <p className="text-4xl font-bold text-orange-400">
                      {totalSessions}
                    </p>

                    <p className="mt-1 text-sm text-zinc-500">
                      Cook sessions
                    </p>
                  </div>
                </div>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-400">
                      Recipes perfected
                    </span>

                    <span className="font-bold text-green-400">
                      {
                        perfectedRecipes.length
                      }
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-green-400"
                      style={{
                        width:
                          recipes.length > 0
                            ? `${Math.max(
                                4,
                                Math.round(
                                  (perfectedRecipes.length /
                                    recipes.length) *
                                    100
                                )
                              )}%`
                            : "0%",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-orange-400">
                Development Pipeline
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                Where the work stands
              </h2>
            </div>

            <Link
              href="/recipes"
              className="hidden text-sm font-semibold text-zinc-400 transition hover:text-white sm:block"
            >
              View Recipe Lab â†’
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <PipelineCard
              label="Future Dishes"
              value={
                futureRecipes.length
              }
              description="Ideas captured and ready for their first real test."
              href="/recipes"
              accentClass="bg-gradient-to-r from-blue-500 to-transparent"
              icon="ðŸ’¡"
            />

            <PipelineCard
              label="In Progress"
              value={
                inProgressRecipes.length
              }
              description="Active recipes currently being tested and refined."
              href="/recipes"
              accentClass="bg-gradient-to-r from-yellow-500 to-transparent"
              icon="ðŸ§ª"
            />

            <PipelineCard
              label="Perfected"
              value={
                perfectedRecipes.length
              }
              description="Reliable dishes ready to execute with confidence."
              href="/recipes"
              accentClass="bg-gradient-to-r from-green-500 to-transparent"
              icon="ðŸ†"
            />
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-900">
            <div className="flex flex-col gap-4 border-b border-white/10 p-6 md:flex-row md:items-center md:justify-between md:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-yellow-400">
                  Active Development
                </p>

                <h2 className="mt-2 text-3xl font-bold">
                  Continue Cooking
                </h2>

                <p className="mt-2 text-zinc-400">
                  Pick up the recipes that
                  still have something to
                  teach you.
                </p>
              </div>

              <Link
                href="/recipes"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                Open Recipe Lab
              </Link>
            </div>

            {inProgressRecipes.length >
            0 ? (
              <div className="grid gap-4 p-6 md:grid-cols-2 md:p-8">
                {inProgressRecipes
                  .slice(0, 2)
                  .map((recipe) => (
                    <Link
                      key={recipe.id}
                      href={`/recipes/${recipe.id}`}
                      className="group flex min-h-56 flex-col justify-end overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-6 transition hover:border-yellow-500/40"
                      style={
                        recipe.image_url
                          ? {
                              backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.98), rgba(0,0,0,0.2)), url("${recipe.image_url}")`,
                              backgroundPosition:
                                "center",
                              backgroundSize:
                                "cover",
                            }
                          : undefined
                      }
                    >
                      <span className="mb-3 w-fit rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-300">
                        In Progress
                      </span>

                      <h3 className="text-2xl font-bold">
                        {recipe.title ||
                          "Untitled Recipe"}
                      </h3>

                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-zinc-300">
                        {recipe.description ||
                          "Continue developing this recipe."}
                      </p>

                      <span className="mt-5 text-sm font-bold text-orange-400">
                        Open Recipe â†’
                      </span>
                    </Link>
                  ))}
              </div>
            ) : (
              <div className="p-6 md:p-8">
                <div className="rounded-3xl border border-dashed border-white/15 bg-black/20 p-10 text-center">
                  <div className="text-5xl">
                    ðŸ§ª
                  </div>

                  <h3 className="mt-5 text-2xl font-bold">
                    Nothing is in progress
                    yet
                  </h3>

                  <p className="mx-auto mt-3 max-w-lg text-zinc-400">
                    Choose a future dish,
                    record a cook session, and
                    begin refining it.
                  </p>

                  <Link
                    href="/recipes"
                    className="mt-6 inline-flex rounded-xl bg-yellow-500 px-5 py-3 font-semibold text-black transition hover:bg-yellow-400"
                  >
                    Choose a Recipe
                  </Link>
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-zinc-900 to-black p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-orange-400">
              Quick Start
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              Add your next dish
            </h2>

            <p className="mt-3 leading-7 text-zinc-400">
              Bring in a recipe from the
              web, photograph a cookbook,
              or begin with your own idea.
            </p>

            <div className="mt-8 space-y-4">
              <Link
                href="/import-url"
                className="group flex items-center gap-4 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-5 transition hover:border-orange-500/50 hover:bg-orange-500/15"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl">
                  ðŸ”—
                </div>

                <div>
                  <h3 className="font-bold">
                    Import a URL
                  </h3>

                  <p className="mt-1 text-sm text-zinc-400">
                    Turn a recipe website
                    into an editable dish.
                  </p>
                </div>

                <span className="ml-auto text-orange-400 transition group-hover:translate-x-1">
                  â†’
                </span>
              </Link>

              <Link
                href="/import-photo"
                className="group flex items-center gap-4 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-5 transition hover:border-orange-500/50 hover:bg-orange-500/15"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl">
                  ðŸ“¸
                </div>

                <div>
                  <h3 className="font-bold">
                    Import photos
                  </h3>

                  <p className="mt-1 text-sm text-zinc-400">
                    Photograph cookbook
                    pages, cards, or notes.
                  </p>
                </div>

                <span className="ml-auto text-orange-400 transition group-hover:translate-x-1">
                  â†’
                </span>
              </Link>

              <Link
                href="/recipes/new"
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-white/20 hover:bg-white/10"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-zinc-800 text-2xl">
                  âœï¸
                </div>

                <div>
                  <h3 className="font-bold">
                    Create manually
                  </h3>

                  <p className="mt-1 text-sm text-zinc-400">
                    Build a dish from your
                    own notes and ideas.
                  </p>
                </div>

                <span className="ml-auto text-zinc-400 transition group-hover:translate-x-1 group-hover:text-white">
                  â†’
                </span>
              </Link>
            </div>

            <div className="mt-8 rounded-2xl border border-white/10 bg-black/30 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">
                  Cook sessions logged
                </span>

                <span className="text-2xl font-bold text-orange-400">
                  {totalSessions}
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-zinc-500">
                Every session is another
                chance to capture what worked
                and what should change.
              </p>
            </div>
          </aside>
        </section>

        <section className="mt-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-orange-400">
                Recent Work
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                Back on the bench
              </h2>
            </div>

            <Link
              href="/recipes"
              className="text-sm font-semibold text-zinc-400 transition hover:text-white"
            >
              View all â†’
            </Link>
          </div>

          {recentRecipes.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentRecipes.map(
                (recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                  />
                )
              )}
            </div>
          ) : (
            <div className="rounded-[2rem] border border-dashed border-white/15 bg-zinc-900/50 p-10 text-center">
              <div className="text-5xl">
                ðŸ½ï¸
              </div>

              <h3 className="mt-5 text-2xl font-bold">
                Your lab is ready
              </h3>

              <p className="mx-auto mt-3 max-w-xl text-zinc-400">
                Import a recipe from a URL
                or photo, or create one
                manually to begin building
                your culinary development
                library.
              </p>

              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/import-url"
                  className="inline-flex justify-center rounded-xl bg-orange-500 px-6 py-3 font-semibold transition hover:bg-orange-400"
                >
                  ðŸ”— Import URL
                </Link>

                <Link
                  href="/import-photo"
                  className="inline-flex justify-center rounded-xl border border-orange-500/30 bg-orange-500/10 px-6 py-3 font-semibold text-orange-300 transition hover:bg-orange-500/20"
                >
                  ðŸ“¸ Import Photos
                </Link>
              </div>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
