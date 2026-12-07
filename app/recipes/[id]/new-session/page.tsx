"use client";

import { useState } from "react";
import { supabase } from "../../../../lib/supabase";
import { useRouter, useParams } from "next/navigation";

export default function NewSessionPage() {
  const router = useRouter();
  const params = useParams();

  const recipeId = params.id as string;

  const [cookDate, setCookDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lessonsLearned, setLessonsLearned] = useState("");
  const [rating, setRating] = useState("");
  const [message, setMessage] = useState("");

  async function saveSession() {
    setMessage("Saving...");

    const { error } = await supabase
      .from("cook_sessions")
      .insert({
        recipe_id: recipeId,
        cook_date: cookDate,
        notes,
        lessons_learned: lessonsLearned,
        rating: Number(rating),
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Session saved!");

    setTimeout(() => {
      router.push(`/recipes/${recipeId}`);
    }, 1000);
  }

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-10">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Development
        </p>

        <h1 className="text-6xl font-bold">
          Record Cook Session
        </h1>

        <p className="mt-4 max-w-3xl text-xl text-zinc-400">
          Capture observations, lessons learned, and improvements while the details are fresh.
        </p>

      </div>

      <div className="grid gap-8 xl:grid-cols-3">

        <div className="space-y-8 xl:col-span-2">

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              Session Information
            </h2>

            <div>
              <label className="mb-2 block text-sm uppercase tracking-widest text-zinc-400">
                Cook Date
              </label>

              <input
                type="date"
                value={cookDate}
                onChange={(e) => setCookDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
              />
            </div>

          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              What Happened?
            </h2>

            <textarea
              rows={8}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document the cook session..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />

          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              Lessons Learned
            </h2>

            <textarea
              rows={8}
              value={lessonsLearned}
              onChange={(e) => setLessonsLearned(e.target.value)}
              placeholder="What would you improve next time?"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
            />

          </section>

        </div>

        <div>

          <div className="sticky top-24 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

            <h2 className="mb-6 text-2xl font-bold">
              Session Rating
            </h2>

            <input
              type="number"
              min="1"
              max="10"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              placeholder="8"
              className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4 text-center text-3xl font-bold"
            />

            <div className="space-y-3">

              <button
                onClick={saveSession}
                className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold"
              >
                Save Session
              </button>

              <button
                onClick={() => router.push(`/recipes/${recipeId}`)}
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