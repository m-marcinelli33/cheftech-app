"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  useParams,
  useRouter,
} from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function RecipePage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [recipe, setRecipe] =
    useState<any>(null);

  const [ingredients, setIngredients] =
    useState<any[]>([]);

  const [steps, setSteps] =
    useState<any[]>([]);

  const [sessions, setSessions] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [notFound, setNotFound] =
    useState(false);

  const [loadError, setLoadError] =
    useState(false);

  useEffect(() => {
    let active = true;

    async function loadRecipe() {
      try {
        setLoading(true);
        setNotFound(false);
        setLoadError(false);

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        if (!session) {
          router.replace("/login");
          return;
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw userError;
        }

        if (!user) {
          router.replace("/login");
          return;
        }

        const {
          data: ownedRecipe,
          error: recipeError,
        } = await supabase
          .from("recipes")
          .select("*")
          .eq("id", id)
          .eq("user_id", user.id)
          .maybeSingle();

        if (recipeError) {
          throw recipeError;
        }

        if (!ownedRecipe) {
          if (active) {
            setNotFound(true);
          }

          return;
        }

        const [
          ingredientsResult,
          stepsResult,
          sessionsResult,
        ] = await Promise.all([
          supabase
            .from("recipe_ingredients")
            .select("*")
            .eq("recipe_id", id),

          supabase
            .from("recipe_steps")
            .select("*")
            .eq("recipe_id", id)
            .order("step_number"),

          supabase
            .from("cook_sessions")
            .select("*")
            .eq("recipe_id", id)
            .order("cook_date", {
              ascending: false,
            }),
        ]);

        if (ingredientsResult.error) {
          throw ingredientsResult.error;
        }

        if (stepsResult.error) {
          throw stepsResult.error;
        }

        if (sessionsResult.error) {
          throw sessionsResult.error;
        }

        if (active) {
          setRecipe(ownedRecipe);

          setIngredients(
            ingredientsResult.data ?? []
          );

          setSteps(
            stepsResult.data ?? []
          );

          setSessions(
            sessionsResult.data ?? []
          );
        }
      } catch (error) {
        console.error(
          "Failed to load recipe:",
          error
        );

        if (active) {
          setLoadError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadRecipe();
    }

    return () => {
      active = false;
    };
  }, [id, router]);

  if (loading) {
    return (
      <main className="p-10 text-white">
        Loading recipe...
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 text-white md:px-8">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
          <h1 className="text-3xl font-bold">
            Recipe Not Found
          </h1>

          <p className="mt-3 text-zinc-400">
            This recipe does not exist or does
            not belong to the signed-in account.
          </p>

          <Link
            href="/recipes"
            className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400"
          >
            Back to Recipe Lab
          </Link>
        </div>
      </main>
    );
  }

  if (loadError || !recipe) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 text-white md:px-8">
        <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8">
          <h1 className="text-3xl font-bold">
            Recipe Could Not Be Loaded
          </h1>

          <p className="mt-3 text-red-200">
            Refresh the page and try again.
          </p>

          <Link
            href="/recipes"
            className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-400"
          >
            Back to Recipe Lab
          </Link>
        </div>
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
        â† Back To Recipe Lab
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
                    src="/soffrittotech-logo.png"
                    alt="SoffrittoTech Perfected"
                    fill
                    priority
                    sizes="144px"
                    className="object-cover"
                  />
                </div>

                <div className="mx-auto -mt-3 w-fit rounded-full border border-green-400/30 bg-green-950 px-4 py-1.5 text-center text-xs font-bold uppercase tracking-[0.16em] text-green-300 shadow-xl">
                  SoffrittoTech Perfected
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
                    ðŸ’¡ Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full border border-yellow-500/20 bg-yellow-900/40 px-4 py-2 text-yellow-300 backdrop-blur-md">
                    ðŸ§ª In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full border border-green-500/30 bg-green-900/40 px-4 py-2 font-semibold text-green-300 backdrop-blur-md">
                    ðŸ† Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="rounded-xl bg-orange-500 px-4 py-3 font-semibold transition hover:bg-orange-400"
                >
                  âœï¸ Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="rounded-xl border border-zinc-700 bg-black/30 px-4 py-3 transition hover:border-orange-500/50"
                >
                  ðŸ“ˆ Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-500"
                >
                  ðŸ—‘ Delete Recipe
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
                    src="/soffrittotech-logo.png"
                    alt="SoffrittoTech Perfected"
                    fill
                    priority
                    sizes="160px"
                    className="object-cover"
                  />
                </div>

                <div className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-green-300">
                  SoffrittoTech Perfected
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-7xl">
                  ðŸ”—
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
                    ðŸ’¡ Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full bg-yellow-900/30 px-4 py-2 text-yellow-300">
                    ðŸ§ª In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full bg-green-900/30 px-4 py-2 text-green-300">
                    ðŸ† Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="rounded-xl bg-orange-500 px-4 py-3 font-semibold"
                >
                  âœï¸ Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="rounded-xl border border-zinc-700 px-4 py-3"
                >
                  ðŸ“ˆ Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold"
                >
                  ðŸ—‘ Delete Recipe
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
                src="/soffrittotech-logo.png"
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-green-400">
                SoffrittoTech Perfected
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



