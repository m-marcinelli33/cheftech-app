"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function ImportUrlPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [recipe, setRecipe] = useState<any>(null);

  async function importRecipe() {
    setLoading(true);

    try {
      const response = await fetch(
        "/api/import-url",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            url,
          }),
        }
      );

      const data =
        await response.json();

      setRecipe(data);
    } catch (err) {
      console.error(err);
      alert("Import failed");
    } finally {
      setLoading(false);
    }
  }

  async function saveImportedRecipe() {
    if (!recipe) return;

    setSaving(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        alert("Sign in first.");
        return;
      }

      const inserted =
        await supabase
          .from("recipes")
          .insert({
            user_id: user.id,
            title: recipe.title,
            source_type: "website",
            source_name: "Website Import",
            source_url: url,
            status: "future",
          })
          .select()
          .single();

      if (inserted.error) {
        throw inserted.error;
      }

      alert(
        "Imported recipe saved successfully."
      );
    } catch (e) {
      console.error(e);
      alert("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Import
        </p>

        <h1 className="text-6xl font-bold">
          Import From URL
        </h1>

      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

        <label className="mb-4 block text-zinc-400">
          Recipe URL
        </label>

        <input
          value={url}
          onChange={(e) =>
            setUrl(e.target.value)
          }
          placeholder="https://..."
          className="mb-6 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
        />

        <button
          onClick={importRecipe}
          disabled={loading}
          className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
        >
          {loading
            ? "Importing..."
            : "Import Recipe"}
        </button>

      </div>

      {recipe?.success && (
        <div className="mt-8 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

          <h2 className="mb-6 text-4xl font-bold">
            {recipe.title}
          </h2>

          {recipe.image && (
            <img
              src={recipe.image}
              alt={recipe.title}
              className="mb-6 max-h-96 rounded-2xl"
            />
          )}

          <p className="mb-8 text-zinc-400">
            {recipe.description}
          </p>

          <button
            onClick={saveImportedRecipe}
            disabled={saving}
            className="rounded-xl bg-green-600 px-6 py-4 font-semibold"
          >
            {saving
              ? "Saving..."
              : "Save Recipe"}
          </button>

        </div>
      )}

    </main>
  );
}