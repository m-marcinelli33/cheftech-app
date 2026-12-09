"use client";

import {
  useEffect,
  useState,
} from "react";
import { supabase } from "../../../../lib/supabase";
import {
  useRouter,
  useParams,
} from "next/navigation";

export default function NewSessionPage() {
  const router = useRouter();
  const params = useParams();

  const recipeId = params.id as string;

  const [userId, setUserId] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [notFound, setNotFound] =
    useState(false);

  const [loadError, setLoadError] =
    useState(false);

  const [cookDate, setCookDate] =
    useState("");

  const [rating, setRating] =
    useState("");

  const [notes, setNotes] =
    useState("");

  const [
    lessonsLearned,
    setLessonsLearned,
  ] = useState("");

  const [
    nextChanges,
    setNextChanges,
  ] = useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    let active = true;

    async function verifyRecipeOwnership() {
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
          .select("id")
          .eq("id", recipeId)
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

        if (active) {
          setUserId(user.id);
        }
      } catch (error) {
        console.error(
          "Failed to verify recipe ownership:",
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

    if (recipeId) {
      verifyRecipeOwnership();
    }

    return () => {
      active = false;
    };
  }, [recipeId, router]);

  async function saveSession() {
    if (!userId) {
      router.replace("/login");
      return;
    }

    if (!cookDate) {
      setMessage(
        "Choose a cook date before saving."
      );
      return;
    }

    const numericRating =
      Number(rating);

    if (
      !Number.isFinite(numericRating) ||
      numericRating < 1 ||
      numericRating > 10
    ) {
      setMessage(
        "Rating must be between 1 and 10."
      );
      return;
    }

    try {
      setSaving(true);
      setMessage("Saving...");

      const {
        data: ownedRecipe,
        error: ownershipError,
      } = await supabase
        .from("recipes")
        .select("id")
        .eq("id", recipeId)
        .eq("user_id", userId)
        .maybeSingle();

      if (ownershipError) {
        throw ownershipError;
      }

      if (!ownedRecipe) {
        setNotFound(true);
        setMessage("");
        return;
      }

      const { error } = await supabase
        .from("cook_sessions")
        .insert({
          recipe_id: recipeId,
          cook_date: cookDate,
          notes: `${notes}

NEXT CHANGES:
${nextChanges}`,
          lessons_learned:
            lessonsLearned,
          rating: numericRating,
        });

      if (error) {
        throw error;
      }

      setMessage("Session saved!");

      router.push(
        `/recipes/${recipeId}`
      );
    } catch (error) {
      console.error(
        "Failed to save cook session:",
        error
      );

      setMessage(
        error instanceof Error
          ? error.message
          : "ST could not save this session."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="p-10 text-white">
        Loading session form...
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-white md:px-8">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
          <h1 className="text-3xl font-bold">
            Recipe Not Found
          </h1>

          <p className="mt-3 text-zinc-400">
            This recipe does not exist or does
            not belong to the signed-in account.
          </p>

          <button
            type="button"
            onClick={() =>
              router.push("/recipes")
            }
            className="mt-6 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white"
          >
            Back to Recipe Lab
          </button>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-white md:px-8">
        <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8">
          <h1 className="text-3xl font-bold">
            Session Form Could Not Be Loaded
          </h1>

          <p className="mt-3 text-red-200">
            Refresh the page and try again.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-white md:px-8 md:py-12">
      <div className="mb-6 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-6 md:mb-10 md:p-10">
        <p className="mb-2 text-xs uppercase tracking-[0.3em] text-orange-400 md:text-sm">
          Recipe Development
        </p>

        <h1 className="text-4xl font-bold md:text-6xl">
          Record Cook Session
        </h1>

        <p className="mt-4 max-w-3xl text-base text-zinc-400 md:text-xl">
          Capture observations, lessons learned,
          and improvements while the details are
          fresh.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-3 xl:gap-8">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
            <h2 className="mb-6 text-xl font-bold md:text-2xl">
              Session Information
            </h2>

            <label className="mb-2 block text-sm uppercase tracking-widest text-zinc-400">
              Cook Date
            </label>

            <input
              type="date"
              value={cookDate}
              onChange={(event) =>
                setCookDate(
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
            <h2 className="mb-6 text-xl font-bold md:text-2xl">
              What Happened?
            </h2>

            <textarea
              rows={8}
              value={notes}
              onChange={(event) =>
                setNotes(
                  event.target.value
                )
              }
              placeholder="What happened during the cook?"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
            <h2 className="mb-6 text-xl font-bold md:text-2xl">
              Lessons Learned
            </h2>

            <textarea
              rows={8}
              value={lessonsLearned}
              onChange={(event) =>
                setLessonsLearned(
                  event.target.value
                )
              }
              placeholder="What did you learn?"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
            <h2 className="mb-6 text-xl font-bold md:text-2xl">
              Next Attempt Changes
            </h2>

            <textarea
              rows={8}
              value={nextChanges}
              onChange={(event) =>
                setNextChanges(
                  event.target.value
                )
              }
              placeholder="Exactly what should change next cook?"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />
          </section>
        </div>

        <div>
          <div className="sticky top-24 rounded-3xl border border-zinc-800 bg-zinc-900 p-5 md:p-8">
            <h2 className="mb-6 text-xl font-bold md:text-2xl">
              Session Rating
            </h2>

            <input
              type="number"
              min="1"
              max="10"
              value={rating}
              onChange={(event) =>
                setRating(
                  event.target.value
                )
              }
              placeholder="8"
              className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4 text-center text-3xl font-bold"
            />

            <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
              <p>1-4 = Major issues</p>
              <p>5-7 = Promising</p>
              <p>8-9 = Strong recipe</p>
              <p>10 = Ready to perfect</p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={saveSession}
                disabled={saving}
                className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : "Save Session"}
              </button>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/recipes/${recipeId}`
                  )
                }
                disabled={saving}
                className="w-full rounded-xl border border-zinc-700 px-6 py-4 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
            </div>

            {message && (
              <p className="mt-4 text-orange-400">
                {message}
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
