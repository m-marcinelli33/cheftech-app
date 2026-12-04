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
        notes: notes,
        lessons_learned: lessonsLearned,
        rating: Number(rating),
      });

    if (error) {
      setMessage(`Error: ${error.message}`);
      return;
    }

    setMessage("Session saved successfully!");

    setTimeout(() => {
      router.push(`/recipes/${recipeId}`);
    }, 1000);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold text-white">
        New Cook Session
      </h1>

      <p className="mt-2 text-zinc-400">
        Recipe Session
      </p>

      <div className="mt-8 space-y-6">

        <div>
          <label className="mb-2 block font-medium">
            Date
          </label>

          <input
            type="date"
            value={cookDate}
            onChange={(e) => setCookDate(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Notes
          </label>

          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Lessons Learned
          </label>

          <textarea
            rows={4}
            value={lessonsLearned}
            onChange={(e) => setLessonsLearned(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">
            Rating (1-10)
          </label>

          <input
            type="number"
            min="1"
            max="10"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>

        <button
          onClick={saveSession}
          className="rounded bg-orange-500 px-4 py-2 text-white"
        >
          Save Session
        </button>

        {message && (
          <p className="text-sm">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}