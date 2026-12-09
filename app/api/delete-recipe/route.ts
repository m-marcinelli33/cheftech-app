import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const authorization =
      req.headers.get("authorization");

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required.",
        },
        {
          status: 401,
        }
      );
    }

    const token = authorization.replace(
      "Bearer ",
      ""
    );

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: authorization,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired session.",
        },
        {
          status: 401,
        }
      );
    }

    const body = await req.json();
    const recipeId = body?.recipeId;

    if (
      typeof recipeId !== "string" ||
      !recipeId.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid recipe ID is required.",
        },
        {
          status: 400,
        }
      );
    }

    const {
      data: ownedRecipe,
      error: ownershipError,
    } = await supabase
      .from("recipes")
      .select("id")
      .eq("id", recipeId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (ownershipError) {
      throw ownershipError;
    }

    if (!ownedRecipe) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Recipe not found or access denied.",
        },
        {
          status: 404,
        }
      );
    }

    const stepsDelete = await supabase
      .from("recipe_steps")
      .delete()
      .eq("recipe_id", recipeId);

    if (stepsDelete.error) {
      throw stepsDelete.error;
    }

    const ingredientsDelete =
      await supabase
        .from("recipe_ingredients")
        .delete()
        .eq("recipe_id", recipeId);

    if (ingredientsDelete.error) {
      throw ingredientsDelete.error;
    }

    const sessionsDelete = await supabase
      .from("cook_sessions")
      .delete()
      .eq("recipe_id", recipeId);

    if (sessionsDelete.error) {
      throw sessionsDelete.error;
    }

    const {
      data: deletedRecipe,
      error: recipeDeleteError,
    } = await supabase
      .from("recipes")
      .delete()
      .eq("id", recipeId)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (recipeDeleteError) {
      throw recipeDeleteError;
    }

    if (!deletedRecipe) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Recipe not found or access denied.",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(
      "Authenticated recipe deletion failed:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Delete failed.",
      },
      {
        status: 500,
      }
    );
  }
}
