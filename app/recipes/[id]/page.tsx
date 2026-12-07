export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: recipe } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .single();

  const { data: ingredients } = await supabase
    .from("recipe_ingredients")
    .select("*")
    .eq("recipe_id", id);

  const { data: steps } = await supabase
    .from("recipe_steps")
    .select("*")
    .eq("recipe_id", id)
    .order("step_number");

  const { data: sessions } = await supabase
    .from("cook_sessions")
    .select("*")
    .eq("recipe_id", id)
    .order("cook_date", {
      ascending: false,
    });

  if (!recipe) {
    return (
      <main className="p-10 text-white">
        Recipe Not Found
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <Link
        href="/recipes"
        className="mb-6 inline-flex text-orange-400"
      >
        ← Back To Recipe Lab
      </Link>

      <div className="mb-8 overflow-hidden rounded-3xl border border-zinc-800">

        {recipe.source_type === "website" ? (
          <div className="flex h-[320px] items-center justify-center bg-gradient-to-br from-orange-950/40 via-zinc-900 to-black text-center">
            <div>
              <div className="text-7xl">
                🔗
              </div>

              <p className="mt-4 text-zinc-500">
                Imported From Website
              </p>
            </div>
          </div>
        ) : (
          <div className="flex h-[320px] items-center justify-center bg-gradient-to-br from-orange-950/40 via-zinc-900 to-black text-center">
            <div>
              <div className="text-7xl">
                🍽️
              </div>

              <p className="mt-4 text-zinc-500">
                Recipe Hero Image
              </p>
            </div>
          </div>
        )}

      </div>

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-zinc-900 p-10">

        <div className="mb-5 flex flex-wrap items-center gap-4">

          <h1 className="text-6xl font-bold">
            {recipe.title}
          </h1>

          {recipe.status === "future" && (
            <span className="rounded-full bg-blue-900/20 px-4 py-2 text-blue-300">
              💡 Future Dish
            </span>
          )}

          {recipe.status === "in_progress" && (
            <span className="rounded-full bg-yellow-900/20 px-4 py-2 text-yellow-300">
              🧪 In Progress
            </span>
          )}

          {recipe.status === "perfected" && (
            <span className="rounded-full bg-green-900/20 px-4 py-2 text-green-300">
              🏆 Perfected
            </span>
          )}

        </div>

        <p className="max-w-4xl text-xl text-zinc-400">
          {recipe.description ||
            "No description provided yet."}
        </p>

        {recipe.source_url && (
          <div className="mt-8 rounded-2xl border border-zinc-700 p-4">

            <p className="mb-2 text-sm text-zinc-500">
              Source
            </p>

            <a
              href={recipe.source_url}
              target="_blank"
              rel="noreferrer"
              className="text-orange-400 break-all"
            >
              {recipe.source_url}
            </a>

          </div>
        )}

      </div>

      <div className="mb-10 grid gap-8 lg:grid-cols-2">

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

          <h2 className="mb-6 text-3xl font-bold">
            Ingredients
          </h2>

          {ingredients?.length ? (
            <div className="space-y-3">

              {ingredients.map((ingredient) => (
                <div
                  key={ingredient.id}
                  className="rounded-xl bg-zinc-800 p-4"
                >
                  {ingredient.ingredient}
                </div>
              ))}

            </div>
          ) : (
            <p className="text-zinc-500">
              No ingredients available.
            </p>
          )}

        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

          <h2 className="mb-6 text-3xl font-bold">
            Instructions
          </h2>

          {steps?.length ? (
            <div className="space-y-4">

              {steps.map((step) => (
                <div
                  key={step.id}
                  className="rounded-xl bg-zinc-800 p-4"
                >
                  <div className="mb-2 font-bold text-orange-400">
                    Step {step.step_number}
                  </div>

                  <div>
                    {step.instruction}
                  </div>
                </div>
              ))}

            </div>
          ) : (
            <p className="text-zinc-500">
              No instructions available.
            </p>
          )}

        </div>

      </div>

      <div className="mb-10 grid gap-6 md:grid-cols-3">

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

          <p className="text-zinc-400">
            Total Sessions
          </p>

          <p className="mt-2 text-5xl font-bold">
            {sessions?.length ?? 0}
          </p>

        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

          <p className="text-zinc-400">
            Ingredients
          </p>

          <p className="mt-2 text-5xl font-bold">
            {ingredients?.length ?? 0}
          </p>

        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

          <p className="text-zinc-400">
            Steps
          </p>

          <p className="mt-2 text-5xl font-bold">
            {steps?.length ?? 0}
          </p>

        </div>

      </div>

    </main>
  );
}