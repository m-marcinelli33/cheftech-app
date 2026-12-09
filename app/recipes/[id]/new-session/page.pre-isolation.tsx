"use client";

import { useState } from "react";
import { supabase } from "../../../../lib/supabase";
import {
  useRouter,
  useParams,
} from "next/navigation";

export default function NewSessionPage() {
  const router = useRouter();
  const params = useParams();

  const recipeId = params.id as string;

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

  async function saveSession() {
    setMessage("Saving...");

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
        rating: Number(rating),
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Session saved!");

    setTimeout(() => {
      router.push(
        `/recipes/${recipeId}`
      );
    }, 1000);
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
          Capture observations,
          lessons learned, and
          improvements while the
          details are fresh.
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
              onChange={(e) =>
                setCookDate(
                  e.target.value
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
              onChange={(e) =>
                setNotes(
                  e.target.value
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
              onChange={(e) =>
                setLessonsLearned(
                  e.target.value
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
              onChange={(e) =>
                setNextChanges(
                  e.target.value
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
              onChange={(e) =>
                setRating(
                  e.target.value
                )
              }
              placeholder="8"
              className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4 text-center text-3xl font-bold"
            />

            <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
              <p>
                1-4 = Major issues
              </p>
              <p>
                5-7 = Promising
              </p>
              <p>
                8-9 = Strong recipe
              </p>
              <p>
                10 = Ready to perfect
              </p>
            </div>

            <div className="space-y-3">

              <button
                onClick={saveSession}
                className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold"
              >
                Save Session
              </button>

              <button
                onClick={() =>
                  router.push(
                    `/recipes/${recipeId}`
                  )
                }
                className="w-full rounded-xl border border-zinc-700 px-6 py-4"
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