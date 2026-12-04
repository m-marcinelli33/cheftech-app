export const dynamic = "force-dynamic";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function RecipesPage() {
  const { data: recipes, error } = await supabase
    .from("recipes")
    .select("*");

  console.log("RECIPES:", recipes);
  console.log("ERROR:", error);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12 text-white">
      <h1 className="text-4xl font-bold mb-2">
        Recipes
      </h1>

      <p className="mb-8 text-zinc-400">
        ChefTech Recipe Library
      </p>

      <ul>
        {recipes?.map((recipe) => (
          <li key={recipe.id}>
  <Link href={`/recipes/${recipe.id}`}>
    {recipe.title}
  </Link>
</li>
        ))}
      </ul>
    </main>
  );
}