"use client";

import {
  useEffect,
  useState,
} from "react";
import {
  useParams,
  useRouter,
} from "next/navigation";
import { supabase } from "../../../../lib/supabase";

export default function DeleteRecipePage() {
  const router = useRouter();
  const params = useParams();

  const id = params.id as string;

  const [loading, setLoading] =
    useState(true);

  const [deleting, setDeleting] =
    useState(false);

  const [notFound, setNotFound] =
    useState(false);

  const [loadError, setLoadError] =
    useState(false);

  useEffect(() => {
    let active = true;

    async function verifyOwnership() {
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

    if (id) {
      verifyOwnership();
    }

    return () => {
      active = false;
    };
  }, [id, router]);

  async function deleteRecipe() {
    const confirmed = confirm(
      "This will permanently delete the recipe, ingredients, steps, and cook sessions. Continue?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeleting(true);

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        "/api/delete-recipe",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
            Authorization:
              `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            recipeId: id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (response.status === 404) {
          setNotFound(true);
          return;
        }

        throw new Error(
          data.error || "Delete failed."
        );
      }

      router.push("/recipes");
    } catch (error) {
      console.error(
        "Failed to delete recipe:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "ST could not delete this recipe."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="p-10 text-white">
        Verifying recipe ownership...
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-white">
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
      <main className="mx-auto max-w-3xl px-4 py-12 text-white">
        <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8">
          <h1 className="text-3xl font-bold">
            Delete Page Could Not Be Loaded
          </h1>

          <p className="mt-3 text-red-200">
            Refresh the page and try again.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 text-white">
      <div className="rounded-3xl border border-red-900/30 bg-red-950/20 p-8">
        <h1 className="mb-4 text-4xl font-bold text-red-400">
          Delete Recipe
        </h1>

        <p className="mb-8 text-zinc-300">
          This action cannot be undone. All
          ingredients, steps, and cook session
          history will be permanently removed.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={deleteRecipe}
            disabled={deleting}
            className="rounded-xl bg-red-600 px-6 py-4 font-semibold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting
              ? "Deleting..."
              : "Delete Recipe"}
          </button>

          <button
            type="button"
            onClick={() =>
              router.back()
            }
            disabled={deleting}
            className="rounded-xl border border-zinc-700 px-6 py-4 transition hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>
    </main>
  );
}
