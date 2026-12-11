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
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <h1 className="mm-display text-3xl">
            Recipe Not Found
          </h1>

          <p className="mt-3 text-[var(--muted)]">
            This recipe does not exist or does
            not belong to the signed-in account.
          </p>

          <Link
            href="/recipes"
            className="mt-6 inline-flex rounded-xl bg-[var(--gold)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--gold-light)]"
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
          <h1 className="mm-display text-3xl">
            Recipe Could Not Be Loaded
          </h1>

          <p className="mt-3 text-red-200">
            Refresh the page and try again.
          </p>

          <Link
            href="/recipes"
            className="mt-6 inline-flex rounded-xl bg-[var(--gold)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--gold-light)]"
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
        className="mb-4 inline-flex text-sm text-[var(--gold)] md:mb-6 md:text-base"
      >
        Back To Recipe Lab
      </Link>

      <div
        className={`relative mb-8 overflow-hidden rounded-3xl border ${
          isPerfected
            ? "border-[var(--gold)]"
            : "border-[var(--border)]"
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
                <div className="relative h-24 w-24 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-black/80 shadow-2xl backdrop-blur-xl md:h-36 md:w-36">
                  <Image
                    src="/modern-monsu-logo.png"
                    alt="Modern Monsù Perfected"
                    fill
                    priority
                    sizes="144px"
                    className="object-cover"
                  />
                </div>

                <div className="mx-auto -mt-3 w-fit rounded-full border border-[var(--border-strong)] bg-[var(--background-deep)] px-4 py-1.5 text-center text-xs font-bold uppercase tracking-[0.16em] text-[var(--gold-light)] shadow-xl">
                  Modern Monsù Perfected
                </div>
              </div>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 md:p-10">
              <h1 className="max-w-4xl mm-display text-3xl leading-tight text-[var(--ivory)] md:text-6xl">
                {recipe.title}
              </h1>

              <div className="mt-3 flex flex-wrap gap-2 md:mt-4 md:gap-3">
                {recipe.status ===
                  "future" && (
                  <span className="rounded-full border border-[var(--border)] bg-[rgba(199,164,88,0.07)] px-4 py-2 text-[var(--muted)] backdrop-blur-md">
                    Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-4 py-2 text-[var(--gold-light)] backdrop-blur-md">
                    In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-2 font-semibold text-[var(--gold-light)] backdrop-blur-md">
                    Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="mm-button-primary px-4 py-3 transition hover:bg-[var(--gold-light)]"
                >
                  Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="mm-button-secondary px-4 py-3 transition"
                >
                  Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-500"
                >
                  Delete Recipe
                </Link>
              </div>
            </div>
          </>
        ) : (
          <div className="relative flex h-[360px] items-center justify-center bg-gradient-to-br from-[var(--surface-raised)] via-[var(--surface)] to-[var(--background-deep)] md:h-[420px]">
            {isPerfected ? (
              <div className="text-center">
                <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-black/50 shadow-2xl">
                  <Image
                    src="/modern-monsu-logo.png"
                    alt="Modern Monsù Perfected"
                    fill
                    priority
                    sizes="160px"
                    className="object-cover"
                  />
                </div>

                <div className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-[var(--gold-light)]">
                  Modern Monsù Perfected
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-7xl">
                  Imported Recipe
                </div>

                <p className="mt-4 text-[var(--subtle)]">
                  Imported From Website
                </p>
              </div>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 md:p-10">
              <h1 className="max-w-4xl mm-display text-3xl leading-tight text-[var(--ivory)] md:text-6xl">
                {recipe.title}
              </h1>

              <div className="mt-3 flex flex-wrap gap-2">
                {recipe.status ===
                  "future" && (
                  <span className="rounded-full bg-[rgba(199,164,88,0.07)] px-4 py-2 text-[var(--muted)]">
                    Future Dish
                  </span>
                )}

                {recipe.status ===
                  "in_progress" && (
                  <span className="rounded-full bg-[var(--primary-soft)] px-4 py-2 text-[var(--gold-light)]">
                    In Progress
                  </span>
                )}

                {isPerfected && (
                  <span className="rounded-full bg-[var(--primary-soft)] px-4 py-2 text-[var(--gold-light)]">
                    Perfected
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="mm-button-primary px-4 py-3"
                >
                  Edit Recipe
                </Link>

                <Link
                  href={`/recipes/${id}/new-session`}
                  className="rounded-xl border border-[var(--border-strong)] px-4 py-3"
                >
                  Record Session
                </Link>

                <Link
                  href={`/recipes/${id}/delete`}
                  className="rounded-xl bg-red-600 px-4 py-3 font-semibold"
                >
                  Delete Recipe
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {isPerfected && (
        <div className="mb-6 rounded-3xl border border-[var(--border)] bg-gradient-to-r from-[var(--primary-soft)] via-[var(--surface)] to-[var(--background-deep)] p-5 md:mb-10 md:p-7">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-black md:h-20 md:w-20">
              <Image
                src="/modern-monsu-logo.png"
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--gold)]">
                Modern Monsù Perfected
              </p>

              <h2 className="mt-1 mm-display text-xl text-[var(--ivory)] md:text-2xl">
                This dish earned its mark.
              </h2>

              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                Developed, tested, and promoted
                to the perfected collection.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 md:mb-10 md:p-10">
        <p className="max-w-4xl text-base text-[var(--muted)] md:text-xl">
          {recipe.description ||
            "No description provided yet."}
        </p>

        {recipe.source_url && (
          <div className="mt-8 rounded-2xl border border-[var(--border-strong)] p-4">
            <p className="mb-2 text-sm text-[var(--subtle)]">
              Source
            </p>

            <a
              href={recipe.source_url}
              target="_blank"
              rel="noreferrer"
              className="break-all text-[var(--gold)]"
            >
              {recipe.source_url}
            </a>
          </div>
        )}
      </div>

      <div className="mb-6 grid gap-6 md:mb-10 md:gap-8 lg:grid-cols-2">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 md:p-8">
          <h2 className="mb-6 mm-display text-3xl">
            Ingredients
          </h2>

          <div className="space-y-3">
            {ingredients?.map(
              (ingredient) => (
                <div
                  key={ingredient.id}
                  className="rounded-xl bg-[var(--surface-raised)] p-4"
                >
                  {ingredient.ingredient}
                </div>
              )
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 md:p-8">
          <h2 className="mb-4 mm-display text-2xl md:mb-6 md:text-3xl">
            Instructions
          </h2>

          <div className="space-y-4">
            {steps?.map((step) => (
              <div
                key={step.id}
                className="rounded-xl bg-[var(--surface-raised)] p-4"
              >
                <div className="mb-2 font-bold text-[var(--gold)]">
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
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <p className="text-[var(--muted)]">
            Total Sessions
          </p>

          <p className="mt-2 mm-display text-3xl md:text-5xl">
            {sessions?.length ?? 0}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <p className="text-[var(--muted)]">
            Ingredients
          </p>

          <p className="mt-2 mm-display text-3xl md:text-5xl">
            {ingredients?.length ??
              0}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <p className="text-[var(--muted)]">
            Steps
          </p>

          <p className="mt-2 mm-display text-3xl md:text-5xl">
            {steps?.length ?? 0}
          </p>
        </div>
      </div>
    </main>
  );
}




