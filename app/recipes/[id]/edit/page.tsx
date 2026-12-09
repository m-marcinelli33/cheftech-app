"use client";

import { useEffect, useState } from "react";
import {
  useParams,
  useRouter,
} from "next/navigation";
import { supabase } from "../../../../lib/supabase";

export default function EditRecipePage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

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

  const [title, setTitle] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [chefNotes, setChefNotes] =
    useState("");

  const [status, setStatus] =
    useState("future");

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
          data,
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

        if (!data) {
          if (active) {
            setNotFound(true);
          }

          return;
        }

        if (active) {
          setUserId(user.id);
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
      } catch (error) {
        console.error(
          "Failed to load recipe for editing:",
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

  async function saveRecipe() {
    if (!userId) {
      router.replace("/login");
      return;
    }

    if (!title.trim()) {
      alert("Recipe title is required.");
      return;
    }

    try {
      setSaving(true);

      const {
        data,
        error,
      } = await supabase
        .from("recipes")
        .update({
          title: title.trim(),
          description,
          chef_notes: chefNotes,
          status,
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        setNotFound(true);
        return;
      }

      router.push(`/recipes/${id}`);
    } catch (error) {
      console.error(
        "Failed to save recipe:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "ChefTech could not save this recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="p-10 text-white">
        Loading recipe...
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
            Recipe Could Not Be Loaded
          </h1>

          <p className="mt-3 text-red-200">
            Refresh the page and try again.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 text-white md:px-8 md:py-12">
      <h1 className="mb-8 text-4xl font-bold">
        Edit Recipe
      </h1>

      <div className="space-y-6 rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
        <div>
          <label className="mb-2 block text-sm text-zinc-400">
            Title
          </label>

          <input
            value={title}
            onChange={(event) =>
              setTitle(event.target.value)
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
            onChange={(event) =>
              setDescription(
                event.target.value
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
            onChange={(event) =>
              setStatus(event.target.value)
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
            onChange={(event) =>
              setChefNotes(
                event.target.value
              )
            }
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={saveRecipe}
            disabled={saving}
            className="rounded-xl bg-orange-500 px-6 py-4 font-semibold transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : "Save Changes"}
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                `/recipes/${id}`
              )
            }
            disabled={saving}
            className="rounded-xl border border-zinc-700 px-6 py-4 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>
    </main>
  );
}
