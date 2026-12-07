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
    recipes?.filter((r) => r.status === "future") ?? [];

  const inProgress =
    recipes?.filter((r) => r.status === "in_progress") ?? [];

  const perfected =
    recipes?.filter((r) => r.status === "perfected") ?? [];

  const RecipeCard = (recipe: any) => (
    <Link
      key={recipe.id}
      href={`/recipes/${recipe.id}`}
      className="group block rounded-2xl border border-zinc-800 bg-zinc-950 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-orange-500"
    >
      <h3 className="text-xl font-bold">
        {recipe.title}
      </h3>

      <p className="mt-3 text-sm text-zinc-400">
        {recipe.description || "No description provided."}
      </p>

      <div className="mt-4 flex items-center gap-2 text-orange-400 opacity-0 transition-opacity group-hover:opacity-100">
        Open Recipe →
      </div>
    </Link>
  );

  return (
    <main className="mx-auto max-w-[1800px] px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-10">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>
            <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
              Culinary Development
            </p>

            <h1 className="text-6xl font-bold">
              Recipe Lab
            </h1>

            <p className="mt-4 max-w-3xl text-xl text-zinc-400">
              Move dishes through your development pipeline.
            </p>
          </div>

          <Link
            href="/recipes/new"
            className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
          >
            + New Recipe
          </Link>

        </div>

      </div>

      <div className="grid gap-8 xl:grid-cols-3">

        <section className="rounded-3xl border border-blue-900/30 bg-zinc-900/70 p-6">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-blue-400">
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

        <section className="rounded-3xl border border-yellow-900/30 bg-zinc-900/70 p-6">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-yellow-400">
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
            {inProgress.map(RecipeCard)}
          </div>

        </section>

        <section className="rounded-3xl border border-green-900/30 bg-zinc-900/70 p-6">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-green-400">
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
            {perfected.map(RecipeCard)}
          </div>

        </section>

      </div>

    </main>
  );
}