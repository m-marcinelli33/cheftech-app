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

  return (
    <main className="mx-auto max-w-6xl px-8 py-10 text-white">
      <div className="mb-10">
        <h1 className="text-5xl font-bold">
          ChefTech
        </h1>

        <p className="mt-3 text-xl text-zinc-400">
          Your culinary knowledge dashboard.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-10">

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">Recipes</p>
          <p className="mt-2 text-4xl font-bold">
            {recipes?.length ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">Cook Sessions</p>
          <p className="mt-2 text-4xl font-bold">
            {sessions?.length ?? 0}
          </p>
        </div>

      </div>

      <div className="mb-10">
        <h2 className="mb-4 text-2xl font-bold">
          Quick Actions
        </h2>

        <div className="flex gap-4">

          <Link
            href="/recipes"
            className="rounded-lg bg-orange-500 px-5 py-3 font-medium text-white"
          >
            View Recipes
          </Link>

        </div>
      </div>

      <div>
        <h2 className="mb-4 text-2xl font-bold">
          Recent Recipes
        </h2>

        <div className="grid gap-4 md:grid-cols-2">

          {recipes?.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 hover:border-orange-500"
            >
              <h3 className="text-xl font-semibold">
                {recipe.title}
              </h3>

              <p className="mt-2 text-zinc-400">
                {recipe.cuisine} • {recipe.category}
              </p>
            </Link>
          ))}

        </div>
      </div>
    </main>
  );
}