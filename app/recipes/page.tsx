"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Recipe = {
  id: string;
  title: string | null;
  description: string | null;
  status: string | null;
  image_url: string | null;
  source_type?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  created_at?: string | null;
};

type PipelineColumnProps = {
  title: string;
  description: string;
  icon: string;
  count: number;
  recipes: Recipe[];
  accent: "blue" | "yellow" | "green";
  emptyTitle: string;
  emptyDescription: string;
};

function getAccentStyles(
  accent: PipelineColumnProps["accent"]
) {
  if (accent === "yellow") {
    return {
      border: "border-[var(--border)]",
      headerBorder: "border-[var(--border)]",
      iconBackground: "bg-[var(--primary-soft)]",
      iconText: "text-[var(--gold-light)]",
      title: "text-[var(--gold-light)]",
      count:
        "border-[var(--border-strong)] bg-[var(--primary-soft)] text-[var(--gold-light)]",
      line:
        "bg-gradient-to-r from-[var(--gold)] via-[var(--gold-dark)] to-transparent",
      cardHover: "hover:border-[var(--gold)]",
      emptyBorder: "border-[var(--border)]",
    };
  }

  if (accent === "green") {
    return {
      border: "border-[var(--border)]",
      headerBorder: "border-[var(--border)]",
      iconBackground: "bg-[rgba(199,164,88,0.08)]",
      iconText: "text-[var(--ivory)]",
      title: "text-[var(--ivory)]",
      count:
        "border-[var(--border-strong)] bg-[var(--primary-soft)] text-[var(--ivory)]",
      line:
        "bg-gradient-to-r from-[var(--gold-light)] via-[var(--gold-dark)] to-transparent",
      cardHover: "hover:border-[var(--gold-light)]",
      emptyBorder: "border-[var(--border)]",
    };
  }

  return {
    border: "border-[var(--border)]",
    headerBorder: "border-[var(--border)]",
    iconBackground: "bg-[rgba(199,164,88,0.07)]",
    iconText: "text-[var(--muted)]",
    title: "text-[var(--muted)]",
    count:
      "border-[var(--border-strong)] bg-[rgba(199,164,88,0.07)] text-[var(--muted)]",
    line:
      "bg-gradient-to-r from-[var(--gold-dark)] via-[var(--gold)] to-transparent",
    cardHover: "hover:border-[var(--gold-dark)]",
    emptyBorder: "border-[var(--border)]",
  };
}

function getSourceLabel(recipe: Recipe) {
  if (recipe.source_type === "website") {
    return "Web Import";
  }

  if (recipe.source_name) {
    return recipe.source_name;
  }

  return "Modern Monsù Recipe";
}

function RecipeCard({
  recipe,
  accent,
}: {
  recipe: Recipe;
  accent: PipelineColumnProps["accent"];
}) {
  const styles = getAccentStyles(accent);

  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className={`group block overflow-hidden border border-[var(--border)] bg-[var(--surface)] transition duration-300 hover:-translate-y-1 ${styles.cardHover}`}
    >
      <div className="relative h-48 overflow-hidden bg-gradient-to-br from-[var(--surface-raised)] via-[var(--surface)] to-[var(--background-deep)]">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.title || "Recipe"}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--primary-soft)] text-4xl">
              🍽️
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
          <span className="rounded-full border border-[var(--border)] bg-[var(--background-deep)]/85 px-3 py-1.5 text-xs font-semibold text-[var(--ivory-deep)] backdrop-blur-md">
            {getSourceLabel(recipe)}
          </span>

          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--background-deep)]/85 ${styles.iconText} backdrop-blur-md transition group-hover:translate-x-1`}
          >
            →
          </span>
        </div>
      </div>

      <div className="p-5">
        <h3 className="line-clamp-2 text-xl font-bold leading-tight text-[var(--ivory)]">
          {recipe.title || "Untitled Recipe"}
        </h3>

        <p className="mt-3 line-clamp-3 min-h-[72px] text-sm leading-6 text-[var(--muted)]">
          {recipe.description ||
            "No description provided yet."}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
          <span className="text-sm font-bold text-[var(--gold)]">
            Open Recipe
          </span>

          <span className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--subtle)] transition group-hover:text-[var(--muted)]">
            View details
          </span>
        </div>
      </div>
    </Link>
  );
}

function PipelineColumn({
  title,
  description,
  icon,
  count,
  recipes,
  accent,
  emptyTitle,
  emptyDescription,
}: PipelineColumnProps) {
  const styles = getAccentStyles(accent);

  return (
    <section
      className={`relative overflow-hidden border bg-[var(--surface)] ${styles.border}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-px ${styles.line}`}
      />

      <div
        className={`border-b p-5 md:p-6 ${styles.headerBorder}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center ${styles.iconBackground} text-2xl`}
            >
              {icon}
            </div>

            <div>
              <h2
                className={`text-xl font-bold md:text-2xl ${styles.title}`}
              >
                {title}
              </h2>

              <p className="mt-1 text-sm leading-6 text-[var(--subtle)]">
                {description}
              </p>
            </div>
          </div>

          <div
            className={`flex min-w-10 items-center justify-center border px-3 py-1.5 text-sm font-bold ${styles.count}`}
          >
            {count}
          </div>
        </div>
      </div>

      <div className="min-h-[320px] p-4 md:min-h-[500px] md:p-5">
        {recipes.length > 0 ? (
          <div className="space-y-5">
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                accent={accent}
              />
            ))}
          </div>
        ) : (
          <div
            className={`flex min-h-[280px] flex-col items-center justify-center border border-dashed bg-[var(--background-deep)]/35 p-8 text-center md:min-h-[450px] ${styles.emptyBorder}`}
          >
            <div
              className={`flex h-16 w-16 items-center justify-center ${styles.iconBackground} text-3xl`}
            >
              {icon}
            </div>

            <h3 className="mt-5 text-xl font-bold text-[var(--ivory)]">
              {emptyTitle}
            </h3>

            <p className="mt-3 max-w-xs text-sm leading-6 text-[var(--subtle)]">
              {emptyDescription}
            </p>

            <Link
              href="/recipes/new"
              className="mt-6 inline-flex border border-[var(--border)] bg-[var(--primary-soft)] px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:border-[var(--gold)] hover:text-[var(--ivory)]"
            >
              Add a Recipe
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default function RecipesPage() {
  const router = useRouter();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadRecipes() {
      try {
        setLoading(true);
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

        const { data, error } = await supabase
          .from("recipes")
          .select("*")
          .eq("user_id", user.id)
          .order("title", {
            ascending: true,
          });

        if (error) {
          console.error(
            "Failed to load Recipe Lab:",
            error
          );

          if (active) {
            setLoadError(true);
          }

          return;
        }

        if (active) {
          setRecipes((data as Recipe[] | null) ?? []);
        }
      } catch (error) {
        console.error(
          "Failed to load Recipe Lab:",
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

    loadRecipes();

    return () => {
      active = false;
    };
  }, [router]);

  const future = recipes.filter(
    (recipe) => recipe.status === "future"
  );

  const inProgress = recipes.filter(
    (recipe) => recipe.status === "in_progress"
  );

  const perfected = recipes.filter(
    (recipe) => recipe.status === "perfected"
  );

  const totalRecipes = recipes.length;

  const activeRecipes =
    future.length + inProgress.length;

  const completionRate =
    totalRecipes > 0
      ? Math.round(
          (perfected.length / totalRecipes) * 100
        )
      : 0;

  if (loading) {
    return (
      <main className="min-h-screen">
        <div className="mx-auto max-w-[1800px] px-4 py-6 md:px-8 md:py-10">
          <div className="mm-surface border p-10 text-center p-10 text-center">
            <p className="text-lg font-semibold text-[var(--ivory)]">
              Loading Recipe Lab...
            </p>
            <p className="mt-2 text-sm text-[var(--subtle)]">
              Loading your recipes.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-[1800px] px-4 py-6 md:px-8 md:py-10">
        <section className="relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-gradient-to-br from-orange-950/40 via-zinc-950 to-black">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[var(--primary-soft)] blur-3xl" />

          <div className="absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-[rgba(199,164,88,0.04)] blur-3xl" />

          <div className="relative grid gap-8 p-7 md:p-10 lg:grid-cols-[1fr_auto] lg:items-end lg:p-12">
            <div>
              <div className="mm-label mb-5 inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--primary-soft)] px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[var(--gold)]" />
                Culinary Development
              </div>

              <h1 className="mm-display text-5xl leading-none text-[var(--ivory)] md:text-7xl">
                Recipe Lab
              </h1>

              <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)] md:text-xl">
                Move every dish from an initial idea to a recipe you
                can execute with confidence.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/recipes/new"
                  className="mm-button-primary inline-flex items-center justify-center px-6 py-4 transition"
                >
                  + New Recipe
                </Link>

                <Link
                  href="/import-url"
                  className="mm-button-secondary inline-flex items-center justify-center px-6 py-4 font-bold transition"
                >
                  Import From URL
                </Link>

                <Link
                  href="/"
                  className="inline-flex items-center justify-center px-5 py-4 font-semibold text-[var(--muted)] transition hover:text-[var(--gold-light)]"
                >
                  ← Dashboard
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 md:gap-4">
              <div className="min-w-24 rounded-2xl border border-[var(--border)] bg-black/30 p-4 text-center backdrop-blur-md md:min-w-32 md:p-5">
                <div className="text-3xl font-bold text-[var(--ivory)] md:text-4xl">
                  {totalRecipes}
                </div>

                <div className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Total
                </div>
              </div>

              <div className="min-w-24 border border-[var(--border)] bg-[var(--primary-soft)] p-4 text-center backdrop-blur-md md:min-w-32 md:p-5">
                <div className="text-3xl font-bold text-[var(--gold-light)] md:text-4xl">
                  {activeRecipes}
                </div>

                <div className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Active
                </div>
              </div>

              <div className="min-w-24 border border-[var(--border)] bg-[rgba(244,238,223,0.035)] p-4 text-center backdrop-blur-md md:min-w-32 md:p-5">
                <div className="text-3xl font-bold text-[var(--ivory)] md:text-4xl">
                  {completionRate}%
                </div>

                <div className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Perfected
                </div>
              </div>
            </div>
          </div>
        </section>

        {loadError && (
          <div className="mt-6 border border-red-400/30 bg-red-950/30 p-5 text-red-200">
            Modern Monsù could not load the Recipe Lab. Refresh the page
            and try again.
          </div>
        )}

        <section className="mt-8">
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)]">
                Development Pipeline
              </p>

              <h2 className="mt-2 mm-display text-3xl text-[var(--ivory)] md:text-4xl">
                Move the work forward
              </h2>
            </div>

            <p className="max-w-xl text-sm leading-6 text-[var(--subtle)] md:text-right">
              Open any recipe to edit the details, record a cook
              session, and advance the dish through its development
              stage.
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <PipelineColumn
              title="Future Dishes"
              description="Captured ideas waiting for their first serious test."
              icon="💡"
              count={future.length}
              recipes={future}
              accent="blue"
              emptyTitle="No future dishes"
              emptyDescription="Add an idea or import a recipe to begin building the development queue."
            />

            <PipelineColumn
              title="In Progress"
              description="Active recipes currently being cooked, evaluated, and refined."
              icon="🧪"
              count={inProgress.length}
              recipes={inProgress}
              accent="yellow"
              emptyTitle="Nothing in progress"
              emptyDescription="Open a future dish and begin developing it through real cook sessions."
            />

            <PipelineColumn
              title="Perfected"
              description="Reliable recipes ready to execute with confidence."
              icon="🏆"
              count={perfected.length}
              recipes={perfected}
              accent="green"
              emptyTitle="Nothing perfected yet"
              emptyDescription="Your finished recipes will appear here after the testing and refinement work is complete."
            />
          </div>
        </section>

        <section className="mt-8 rounded-[2rem] border border-[var(--border)] bg-gradient-to-r from-zinc-900 via-zinc-950 to-black p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)]">
                Add to the Lab
              </p>

              <h2 className="mt-2 mm-display text-2xl text-[var(--ivory)] md:text-3xl">
                Bring in the next dish
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
                Import a structured recipe from the web or start from
                a blank page with your own concept.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/import-url"
                className="mm-button-secondary inline-flex items-center justify-center px-5 py-3 font-semibold transition"
              >
                🔗 Import URL
              </Link>

              <Link
                href="/recipes/new"
                className="mm-button-primary inline-flex items-center justify-center px-5 py-3 font-semibold transition"
              >
                + Create Manually
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}




