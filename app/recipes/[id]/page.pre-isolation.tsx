export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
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

  let heroImage = "";

  if (recipe.image_url) {
    const hrefMatch =
      recipe.image_url.match(
        /href="([^"]+)"/i
      );

    heroImage =
      hrefMatch?.[1] ||
      recipe.image_url;
  }

  const isPerfected =
    recipe.status === "perfected";

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-white md:px-8 md:py-12">
      <Link
        href="/recipes"
        className="mb-4 inline-flex text-sm text-orange-400 md:mb-6 md:text-base"
      >
        ← Back To Recipe Lab
      </Link>

      <div
        className={`relative mb-8 overflow-hidden rounded-3xl border ${
          isPerfected
            ? "border-green-500/40"
            : "border-zinc-800"
        }`}
      >
        {heroImage ? (
          <>
            <img
              src={heroImage}
              alt={recipe.title}
              className="h-[280px] w-full object-cover md:h-[460px]"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />

            {isPerfected && (
              <div className="absolute right-4 top-4 md:right-8 md:top-8">
                <div className="relative h-24 w-24 overflow-hidden rounded-3xl border border-green-400/30 bg-black/80 shadow-2xl backdrop-blur-xl md:h-36 md:w-36">
                  <Image
                    src="/cheftech-perfected.png"
                    alt="ChefTech Perfected"
                    fill
                    priority
                    sizes="144px"
                    className="object-cover"
                  />
                </div>

                <div className="mx-auto -mt-3 w-fit rounded-full border border-green-400/30 bg-green-950 px-4 py-1.5 text-center text-xs font-bold uppercase tracking-[0.16em] text-green-300 shadow-xl">
                  ChefTech Perfected
                </div>
              </div>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 md:p-10">
              <h1 className="max-w-4xl text-3xl font-bold leading-tight md:text-6xl">
                {recipe.title}
              </h1>

              <div className="mt-3 flex flex-wrap gap-2 md:mt-4 md:gap-3">
                {recipe.status ===
                  "future" && (
                  <span className="rounded-full border border-blue-500/20 bg-blue-900/40 px-4 py-2 text-blue-300 backdrop-blur-md">
                    💡 Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full border border-yellow-500/20 bg-yellow-900/40 px-4 py-2 text-yellow-300 backdrop-blur-md">
                    🧪 In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full border border-green-500/30 bg-green-900/40 px-4 py-2 font-semibold text-green-300 backdrop-blur-md">
                    🏆 Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="rounded-xl bg-orange-500 px-4 py-3 font-semibold transition hover:bg-orange-400"
                >
                  ✏️ Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="rounded-xl border border-zinc-700 bg-black/30 px-4 py-3 transition hover:border-orange-500/50"
                >
                  📈 Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-500"
                >
                  🗑 Delete Recipe
                </Link>
              </div>
            </div>
          </>
        ) : (
          <div className="relative flex h-[360px] items-center justify-center bg-gradient-to-br from-orange-950/40 via-zinc-900 to-black md:h-[420px]">
            {isPerfected ? (
              <div className="text-center">
                <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-3xl border border-green-400/30 bg-black/50 shadow-2xl">
                  <Image
                    src="/cheftech-perfected.png"
                    alt="ChefTech Perfected"
                    fill
                    priority
                    sizes="160px"
                    className="object-cover"
                  />
                </div>

                <div className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-green-300">
                  ChefTech Perfected
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-7xl">
                  🔗
                </div>

                <p className="mt-4 text-zinc-500">
                  Imported From Website
                </p>
              </div>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 md:p-10">
              <h1 className="max-w-4xl text-3xl font-bold leading-tight md:text-6xl">
                {recipe.title}
              </h1>

              <div className="mt-3 flex flex-wrap gap-2">
                {recipe.status ===
                  "future" && (
                  <span className="rounded-full bg-blue-900/30 px-4 py-2 text-blue-300">
                    💡 Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full bg-yellow-900/30 px-4 py-2 text-yellow-300">
                    🧪 In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full bg-green-900/30 px-4 py-2 text-green-300">
                    🏆 Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="rounded-xl bg-orange-500 px-4 py-3 font-semibold"
                >
                  ✏️ Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="rounded-xl border border-zinc-700 px-4 py-3"
                >
                  📈 Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold"
                >
                  🗑 Delete Recipe
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {isPerfected && (
        <div className="mb-6 rounded-3xl border border-green-500/20 bg-gradient-to-r from-green-950/30 via-zinc-900 to-zinc-950 p-5 md:mb-10 md:p-7">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-green-500/20 bg-black md:h-20 md:w-20">
              <Image
                src="/cheftech-perfected.png"
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-400">
                ChefTech Perfected
              </p>

              <h2 className="mt-1 text-xl font-bold md:text-2xl">
                This dish earned its mark.
              </h2>

              <p className="mt-1 text-sm leading-6 text-zinc-400">
                Developed, tested, and promoted
                to the perfected collection.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:mb-10 md:p-10">
        <p className="max-w-4xl text-base text-zinc-400 md:text-xl">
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
              className="break-all text-orange-400"
            >
              {recipe.source_url}
            </a>
          </div>
        )}
      </div>

      <div className="mb-6 grid gap-6 md:mb-10 md:gap-8 lg:grid-cols-2">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
          <h2 className="mb-6 text-3xl font-bold">
            Ingredients
          </h2>

          <div className="space-y-3">
            {ingredients?.map(
              (ingredient) => (
                <div
                  key={ingredient.id}
                  className="rounded-xl bg-zinc-800 p-4"
                >
                  {ingredient.ingredient}
                </div>
              )
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
          <h2 className="mb-4 text-2xl font-bold md:mb-6 md:text-3xl">
            Instructions
          </h2>

          <div className="space-y-4">
            {steps?.map((step) => (
              <div
                key={step.id}
                className="rounded-xl bg-zinc-800 p-4"
              >
                <div className="mb-2 font-bold text-orange-400">
                  Step{" "}
                  {step.step_number}
                </div>

                {step.instruction}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-10 grid gap-4 md:grid-cols-3 md:gap-6">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Total Sessions
          </p>

          <p className="mt-2 text-3xl font-bold md:text-5xl">
            {sessions?.length ?? 0}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Ingredients
          </p>

          <p className="mt-2 text-3xl font-bold md:text-5xl">
            {ingredients?.length ??
              0}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Steps
          </p>

          <p className="mt-2 text-3xl font-bold md:text-5xl">
            {steps?.length ?? 0}
          </p>
        </div>
      </div>
    </main>
  );
}