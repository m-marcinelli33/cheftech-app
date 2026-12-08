export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RecipesPage() {
  const { data: recipes } = await supabase
    .from("recipes")
    .select("*")
    .order("title");

  const future =
    recipes?.filter(
      (r) => r.status === "future"
    ) ?? [];

  const inProgress =
    recipes?.filter(
      (r) =>
        r.status === "in_progress"
    ) ?? [];

  const perfected =
    recipes?.filter(
      (r) =>
        r.status === "perfected"
    ) ?? [];

 const RecipeCard = (
  recipe: any
) => (
  <div
    key={recipe.id}
    className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 md:p-5"
  >

    <Link
      href={`/recipes/${recipe.id}`}
      className="block"
    >
      <h3 className="text-lg font-bold leading-tight md:text-xl">
        {recipe.title}
      </h3>

      <p className="mt-3 line-clamp-4 text-sm text-zinc-400">
        {recipe.description ||
          "No description provided."}
      </p>

      <div className="mt-4 text-sm font-medium text-orange-400">
        Open Recipe →
      </div>
    </Link>

    <button
      onClick={async () => {
        const confirmed =
          confirm(
            `Delete "${recipe.title}"?`
          );

        if (!confirmed) return;

        const response =
          await fetch(
            "/api/delete-recipe",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body: JSON.stringify({
                recipeId:
                  recipe.id,
              }),
            }
          );

        const data =
          await response.json();

        if (
          data.success
        ) {
          window.location.reload();
        } else {
          alert(
            "Delete failed."
          );
        }
      }}
      className="mt-4 w-full rounded-xl bg-red-900/30 px-4 py-3 font-semibold text-red-300 hover:bg-red-900/50"
    >
      🗑 Delete Recipe
    </button>

  </div>
);
  return (
    <main className="mx-auto max-w-[1800px] px-4 py-6 text-white md:px-8 md:py-12">

      <div className="mb-6 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-6 md:mb-10 md:p-10">

        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div>
            <p className="mb-2 text-xs uppercase tracking-[0.3em] text-orange-400 md:text-sm">
              Culinary Development
            </p>

            <h1 className="text-4xl font-bold md:text-6xl">
              Recipe Lab
            </h1>

            <p className="mt-3 max-w-3xl text-base text-zinc-400 md:mt-4 md:text-xl">
              Move dishes through your
              development pipeline.
            </p>
          </div>

          <Link
            href="/recipes/new"
            className="inline-flex items-center justify-center rounded-xl bg-orange-500 px-6 py-4 text-center font-semibold"
          >
            + New Recipe
          </Link>

        </div>

      </div>

      <div className="grid gap-6 xl:grid-cols-3 xl:gap-8">

        <section className="rounded-3xl border border-blue-900/30 bg-zinc-900/70 p-5 md:p-6">

          <div className="mb-5 flex items-center justify-between">

            <div>
              <h2 className="text-xl font-bold text-blue-400 md:text-2xl">
                💡 Future Dishes
              </h2>

              <p className="mt-1 text-sm text-zinc-400">
                Ideas worth exploring.
              </p>
            </div>

            <div className="rounded-full bg-blue-900/20 px-3 py-1 text-blue-300">
              {future.length}
            </div>

          </div>

          <div className="space-y-4">
            {future.map(RecipeCard)}
          </div>

        </section>

        <section className="rounded-3xl border border-yellow-900/30 bg-zinc-900/70 p-5 md:p-6">

          <div className="mb-5 flex items-center justify-between">

            <div>
              <h2 className="text-xl font-bold text-yellow-400 md:text-2xl">
                🧪 In Progress
              </h2>

              <p className="mt-1 text-sm text-zinc-400">
                Actively being refined.
              </p>
            </div>

            <div className="rounded-full bg-yellow-900/20 px-3 py-1 text-yellow-300">
              {inProgress.length}
            </div>

          </div>

          <div className="space-y-4">
            {inProgress.map(
              RecipeCard
            )}
          </div>

        </section>

        <section className="rounded-3xl border border-green-900/30 bg-zinc-900/70 p-5 md:p-6">

          <div className="mb-5 flex items-center justify-between">

            <div>
              <h2 className="text-xl font-bold text-green-400 md:text-2xl">
                🏆 Perfected
              </h2>

              <p className="mt-1 text-sm text-zinc-400">
                Ready for execution.
              </p>
            </div>

            <div className="rounded-full bg-green-900/20 px-3 py-1 text-green-300">
              {perfected.length}
            </div>

          </div>

          <div className="space-y-4">
            {perfected.map(
              RecipeCard
            )}
          </div>

        </section>

      </div>

    </main>
  );
}