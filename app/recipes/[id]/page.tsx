import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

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
        Recipe not found
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-8 py-12 text-white">
      <h1 className="text-5xl font-bold">
        {recipe.title}
      </h1>

      <div className="mt-4 flex gap-3">
        <span className="rounded-full bg-orange-500/20 px-3 py-1 text-orange-300">
          {recipe.cuisine}
        </span>

        <span className="rounded-full bg-zinc-800 px-3 py-1">
          {recipe.category}
        </span>
      </div>

      <p className="mt-6 text-lg text-zinc-400">
        {recipe.description}
      </p>

      <div className="mt-8">
        <Link
          href={`/recipes/${id}/new-session`}
          className="inline-block rounded-lg bg-orange-500 px-4 py-2 text-white"
        >
          + Add Cook Session
        </Link>
      </div>

      <div className="mt-12">
        <h2 className="text-2xl font-bold">
          Cook Sessions
        </h2>

        {sessions?.length === 0 && (
          <p className="mt-4 text-zinc-500">
            No sessions yet.
          </p>
        )}

        <div className="mt-6 space-y-4">
          {sessions?.map((session) => (
            <div
              key={session.id}
              className="rounded-xl border border-zinc-800 p-5"
            >
              <p className="text-sm text-zinc-500">
                {session.cook_date}
              </p>

              <h3 className="mt-2 font-semibold">
                Notes
              </h3>

              <p>
                {session.notes}
              </p>

              <h3 className="mt-4 font-semibold">
                Lessons Learned
              </h3>

              <p>
                {session.lessons_learned}
              </p>

              <p className="mt-4 text-orange-400">
                Rating: {session.rating}/10
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}