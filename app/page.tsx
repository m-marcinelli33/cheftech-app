export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@supabase/supabase-js";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function HomePage() {
  
    const { data: recipes } = await supabase
    .from("recipes")
    .select("status");

  const { data: sessions } = await supabase
    .from("cook_sessions")
    .select("id");

  const future =
    recipes?.filter(
      (r) => r.status === "future"
    ).length ?? 0;

  const inProgress =
    recipes?.filter(
      (r) =>
        r.status === "in_progress"
    ).length ?? 0;

  const perfected =
    recipes?.filter(
      (r) =>
        r.status === "perfected"
    ).length ?? 0;

  const totalSessions =
    sessions?.length ?? 0;
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-white md:px-8 md:py-12">

      <div className="mb-8 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-6 md:p-12">

        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-orange-400 md:text-sm">
          Culinary Development Platform
        </p>

        <h1 className="text-4xl font-bold leading-none md:text-7xl">
          Build Better
          <br />
          Recipes.
        </h1>

        <p className="mt-6 max-w-3xl text-base text-zinc-400 md:text-xl">
          Import recipes. Test them.
          Improve them. Perfect them.
        </p>

      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-3">

        <div className="rounded-3xl border border-blue-900/30 bg-zinc-900 p-6">

          <p className="text-sm text-zinc-400">
            Development Stage
          </p>

          <h2 className="mt-2 text-5xl font-bold text-blue-400">
  {future}
</h2>

          <p className="mt-2 text-zinc-500">
            Ideas worth testing.
          </p>

        </div>

        <div className="rounded-3xl border border-yellow-900/30 bg-zinc-900 p-6">

          <p className="text-sm text-zinc-400">
            Active Work
          </p>

         <h2 className="mt-2 text-5xl font-bold text-yellow-400">
  {inProgress}
</h2>

          <p className="mt-2 text-zinc-500">
            Recipes currently being refined.
          </p>

        </div>

        <div className="rounded-3xl border border-green-900/30 bg-zinc-900 p-6">

          <p className="text-sm text-zinc-400">
            Completed
          </p>

          <h2 className="mt-2 text-5xl font-bold text-green-400">
  {perfected}
</h2>

          <p className="mt-2 text-zinc-500">
            Recipes ready for execution.
          </p>

        </div>

      </div>

      <div className="mb-8 rounded-3xl border border-zinc-800 bg-zinc-900 p-6 md:p-8">

        <div className="mb-6 flex items-center justify-between">

          <div>
            <h2 className="text-2xl font-bold">
              🔥 Continue Cooking
            </h2>

            <p className="mt-2 text-zinc-400">
              Jump back into recipe development.
            </p>
          </div>

        </div>

        <Link
          href="/recipes"
          className="inline-flex rounded-xl bg-orange-500 px-6 py-4 font-semibold"
        >
          Open Recipe Lab →
        </Link>

      </div>

      <div className="grid gap-6 md:grid-cols-2">

        <Link
          href="/import-url"
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition hover:border-orange-500"
        >
          <div className="mb-4 text-4xl">
            🔗
          </div>

          <h2 className="text-2xl font-bold">
            Import Recipe URL
          </h2>

          <p className="mt-4 text-zinc-400">
            Convert recipes from websites
            into editable ChefTech recipes.
          </p>
        </Link>

        <Link
          href="/recipes/new"
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition hover:border-orange-500"
        >
          <div className="mb-4 text-4xl">
            ✍️
          </div>

          <h2 className="text-2xl font-bold">
            Create Manually
          </h2>

          <p className="mt-4 text-zinc-400">
            Build a recipe completely
            from scratch.
          </p>
        </Link>

        <Link
          href="/recipes"
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition hover:border-orange-500"
        >
          <div className="mb-4 text-4xl">
            🧪
          </div>

          <h2 className="text-2xl font-bold">
            Recipe Lab
          </h2>

          <p className="mt-4 text-zinc-400">
            Manage Future, In Progress,
            and Perfected recipes.
          </p>
        </Link>

        <Link
          href="/recipes"
          className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8 transition hover:border-orange-500"
        >
          <div className="mb-4 text-4xl">
            📈
          </div>

          <h2 className="text-2xl font-bold">
            Cook Sessions
          </h2>

          <p className="mt-4 text-zinc-400">
            Track lessons learned and
            improve recipes over time.
          </p>
        </Link>

      </div>

    </main>
  );
}