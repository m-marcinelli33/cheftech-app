export const revalidate = 0;
export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function HomePage() {
  const { data: recipes } = await supabase
    .from("recipes")
    .select("*");

  const { data: sessions } = await supabase
    .from("cook_sessions")
    .select("*");

  const perfected =
    recipes?.filter((r) => r.status === "perfected").length ?? 0;

  const inProgress =
    recipes?.filter((r) => r.status === "in_progress").length ?? 0;

  const future =
    recipes?.filter((r) => r.status === "future").length ?? 0;

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <div className="mb-12 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-3 text-orange-400 uppercase tracking-[0.3em]">
          Culinary Development Platform
        </p>

        <h1 className="text-7xl font-bold leading-none">
          Build Better
          <br />
          Recipes.
        </h1>

        <p className="mt-6 max-w-3xl text-xl text-zinc-400">
          Capture ideas, iterate through experiments,
          and turn great dishes into repeatable systems.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">

          <Link
            href="/recipes/new"
            className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
          >
            Start New Recipe
          </Link>

          <Link
            href="/recipes"
            className="rounded-xl border border-zinc-700 px-6 py-4 font-semibold"
          >
            Open Recipe Lab
          </Link>

        </div>

      </div>

      <div className="mb-12 grid gap-6 md:grid-cols-4">

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="text-4xl">📚</div>

          <p className="mt-3 text-zinc-400">
            Recipes
          </p>

          <p className="mt-2 text-5xl font-bold">
            {recipes?.length ?? 0}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="text-4xl">💡</div>

          <p className="mt-3 text-zinc-400">
            Future Dishes
          </p>

          <p className="mt-2 text-5xl font-bold text-blue-400">
            {future}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="text-4xl">🧪</div>

          <p className="mt-3 text-zinc-400">
            In Progress
          </p>

          <p className="mt-2 text-5xl font-bold text-yellow-400">
            {inProgress}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="text-4xl">🏆</div>

          <p className="mt-3 text-zinc-400">
            Perfected
          </p>

          <p className="mt-2 text-5xl font-bold text-green-400">
            {perfected}
          </p>
        </div>

      </div>

      <div className="mb-8 flex items-center justify-between">

        <div>
          <h2 className="text-4xl font-bold">
            Active Development
          </h2>

          <p className="mt-2 text-zinc-400">
            Continue refining your dishes.
          </p>
        </div>

        <Link
          href="/recipes"
          className="text-orange-400"
        >
          View All →
        </Link>

      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">

        {recipes?.map((recipe) => (
          <Link
            key={recipe.id}
            href={`/recipes/${recipe.id}`}
            className="group rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition-all hover:-translate-y-1 hover:border-orange-500"
          >
            <h3 className="text-2xl font-bold">
              {recipe.title}
            </h3>

            <p className="mt-4 min-h-[70px] text-zinc-400">
              {recipe.description ||
                "No description provided yet."}
            </p>

            <div className="mt-6">

              {recipe.status === "future" && (
                <span className="rounded-full bg-blue-900/20 px-3 py-1 text-blue-300">
                  💡 Future Dish
                </span>
              )}

              {recipe.status === "in_progress" && (
                <span className="rounded-full bg-yellow-900/20 px-3 py-1 text-yellow-300">
                  🧪 In Progress
                </span>
              )}

              {recipe.status === "perfected" && (
                <span className="rounded-full bg-green-900/20 px-3 py-1 text-green-300">
                  🏆 Perfected
                </span>
              )}

            </div>

            <div className="mt-6 text-orange-400 opacity-0 transition-opacity group-hover:opacity-100">
              Open Recipe →
            </div>

          </Link>
        ))}

      </div>

    </main>
  );
}