export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: recipe } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .single();

  const { data: sessions } = await supabase
    .from("cook_sessions")
    .select("*")
    .eq("recipe_id", id)
    .order("cook_date", { ascending: false });

  if (!recipe) {
    return (
      <main className="p-10 text-white">
        Recipe Not Found
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-8 py-12 text-white">

      <Link
        href="/recipes"
        className="mb-6 inline-flex text-orange-400"
      >
        ← Back To Recipe Lab
      </Link>

      <div className="mb-8 overflow-hidden rounded-3xl border border-zinc-800">

        <div className="flex h-[320px] items-center justify-center bg-gradient-to-br from-orange-950/40 via-zinc-900 to-black">
          <div className="text-center">
            <div className="text-7xl">
              🍽️
            </div>

            <p className="mt-4 text-zinc-500">
              Recipe Hero Image
            </p>
          </div>
        </div>

      </div>

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-zinc-900 p-10">

        <div className="mb-5 flex flex-wrap items-center gap-4">

          <h1 className="text-6xl font-bold">
            {recipe.title}
          </h1>

          {recipe.status === "future" && (
            <span className="rounded-full bg-blue-900/20 px-4 py-2 text-blue-300">
              💡 Future Dish
            </span>
          )}

          {recipe.status === "in_progress" && (
            <span className="rounded-full bg-yellow-900/20 px-4 py-2 text-yellow-300">
              🧪 In Progress
            </span>
          )}

          {recipe.status === "perfected" && (
            <span className="rounded-full bg-green-900/20 px-4 py-2 text-green-300">
              🏆 Perfected
            </span>
          )}

        </div>

        <p className="max-w-4xl text-xl text-zinc-400">
          {recipe.description ||
            "No description provided yet."}
        </p>

        <div className="mt-8 flex flex-wrap gap-4">

          <Link
            href={`/recipes/${id}/new-session`}
            className="rounded-xl bg-orange-500 px-6 py-4 font-semibold"
          >
            + Record Cook Session
          </Link>

          <button className="rounded-xl border border-zinc-700 px-6 py-4">
            Edit Recipe
          </button>

        </div>

      </div>

      <div className="mb-10 grid gap-6 md:grid-cols-3">

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Total Sessions
          </p>

          <p className="mt-2 text-5xl font-bold">
            {sessions?.length ?? 0}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Status
          </p>

          <p className="mt-2 text-2xl font-bold">
            {recipe.status}
          </p>
        </div>

        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
          <p className="text-zinc-400">
            Focus
          </p>

          <p className="mt-2 text-2xl font-bold">
            Continuous Improvement
          </p>
        </div>

      </div>

      <div className="mb-6">
        <h2 className="text-4xl font-bold">
          Development Timeline
        </h2>

        <p className="mt-2 text-zinc-400">
          Every cook session, lesson, and iteration.
        </p>
      </div>

      {sessions?.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-10 text-center">
          <div className="text-6xl">
            🍝
          </div>

          <p className="mt-4 text-zinc-400">
            No cook sessions yet.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {sessions?.map((session, index) => (
            <div
              key={session.id}
              className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8"
            >
              <div className="mb-6 flex items-center justify-between">

                <div>
                  <div className="text-xs uppercase tracking-widest text-zinc-500">
                    Session #{(sessions?.length ?? 0) - index}
                  </div>

                  <h3 className="mt-2 text-2xl font-bold">
                    Cook Session
                  </h3>
                </div>

                <div className="rounded-full bg-zinc-800 px-4 py-2">
                  {session.cook_date}
                </div>

              </div>

              <div className="mb-5">
                <div className="mb-2 text-xs uppercase tracking-widest text-zinc-500">
                  Notes
                </div>

                <div className="text-zinc-300">
                  {session.notes}
                </div>
              </div>

              <div className="mb-5">
                <div className="mb-2 text-xs uppercase tracking-widest text-zinc-500">
                  Lessons Learned
                </div>

                <div className="text-zinc-300">
                  {session.lessons_learned}
                </div>
              </div>

              <div className="inline-flex rounded-full bg-orange-500/20 px-4 py-2 text-orange-300">
                Rating: {session.rating}/10
              </div>

            </div>
          ))}
        </div>
      )}

    </main>
  );
}