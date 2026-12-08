import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { recipeId } = await req.json();

    await supabase
      .from("recipe_steps")
      .delete()
      .eq("recipe_id", recipeId);

    await supabase
      .from("recipe_ingredients")
      .delete()
      .eq("recipe_id", recipeId);

    await supabase
      .from("cook_sessions")
      .delete()
      .eq("recipe_id", recipeId);

    const { error } = await supabase
      .from("recipes")
      .delete()
      .eq("id", recipeId);

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json({
      success: false,
      error: "Delete failed",
    });
  }
}
