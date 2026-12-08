"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabase";

export default function EditRecipePage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [chefNotes, setChefNotes] =
    useState("");

  const [status, setStatus] =
    useState("future");

  useEffect(() => {
    loadRecipe();
  }, []);

  async function loadRecipe() {
    const { data } = await supabase
      .from("recipes")
      .select("*")
      .eq("id", id)
      .single();

    if (data) {
      setTitle(data.title || "");
      setDescription(
        data.description || ""
      );
      setChefNotes(
        data.chef_notes || ""
      );
      setStatus(
        data.status || "future"
      );
    }

    setLoading(false);
  }

  async function saveRecipe() {
    setSaving(true);

    const { error } = await supabase
      .from("recipes")
      .update({
        title,
        description,
        chef_notes: chefNotes,
        status,
      })
      .eq("id", id);

    if (error) {
      alert(error.message);
      setSaving(false);
      return;
    }

    router.push(`/recipes/${id}`);
  }

  if (loading) {
    return (
      <main className="p-10 text-white">
        Loading...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 text-white md:px-8 md:py-12">

      <h1 className="mb-8 text-4xl font-bold">
        ✏️ Edit Recipe
      </h1>

      <div className="space-y-6 rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

        <div>
          <label className="mb-2 block text-sm text-zinc-400">
            Title
          </label>

          <input
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-zinc-400">
            Description
          </label>

          <textarea
            rows={5}
            value={description}
            onChange={(e) =>
              setDescription(
                e.target.value
              )
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-zinc-400">
            Status
          </label>

          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value
              )
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          >
            <option value="future">
              Future
            </option>
            <option value="in_progress">
              In Progress
            </option>
            <option value="perfected">
              Perfected
            </option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm text-zinc-400">
            Chef Notes
          </label>

          <textarea
            rows={8}
            value={chefNotes}
            onChange={(e) =>
              setChefNotes(
                e.target.value
              )
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />
        </div>

        <div className="flex gap-3">

          <button
            onClick={saveRecipe}
            disabled={saving}
            className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
          >
            {saving
              ? "Saving..."
              : "Save Changes"}
          </button>

          <button
            onClick={() =>
              router.push(
                `/recipes/${id}`
              )
            }
            className="rounded-xl border border-zinc-700 px-6 py-4"
          >
            Cancel
          </button>

        </div>

      </div>

    </main>
  );
}