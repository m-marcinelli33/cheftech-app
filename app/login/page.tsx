"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function loginWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "https://cheftech.app",
      },
    });
  }

  async function loginWithEmail() {
    setLoading(true);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: "https://cheftech.app",
      },
    });

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Check your email for your login link.");
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-xl items-center px-8">

      <div className="w-full rounded-3xl border border-zinc-800 bg-zinc-900 p-10">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          ChefTech
        </p>

        <h1 className="mb-8 text-5xl font-bold">
          Sign In
        </h1>

        <button
          onClick={loginWithGoogle}
          className="mb-4 w-full rounded-xl bg-white px-6 py-4 text-black font-semibold"
        >
          Continue with Google
        </button>

        <div className="my-6 text-center text-zinc-500">
          or
        </div>

        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
        />

        <button
          onClick={loginWithEmail}
          disabled={loading}
          className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold"
        >
          {loading ? "Sending..." : "Continue with Email"}
        </button>

      </div>

    </main>
  );
}