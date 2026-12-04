import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RecipesPage() {
  const { data: recipes } = await supabase
    .from("recipes")
    .select("*")
    .order("title");
    console.log(recipes);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Recipes
        </h1>

        <p className="mt-2 text-zinc-400">
          ChefTech Recipe Library
        </p>
      </header>

      <section aria-label="Recipe list">
        <ul className="divide-y rounded-lg border">
          {recipes?.map((recipe) => (
            <li key={recipe.id}>
              <Link
                href="/recipes/lasagna"
                className="block p-4 font-medium hover:bg-zinc-900"
              >
                {recipe.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}