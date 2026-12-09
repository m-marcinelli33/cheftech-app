"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type EmailMode =
  | "signin"
  | "signup";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [mode, setMode] =
    useState<EmailMode>("signin");

  const [loading, setLoading] =
    useState(false);

  const [providerLoading, setProviderLoading] =
    useState<
      "google" |
      "azure" |
      null
    >(null);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function checkSession() {
      const {
        data: { session },
      } =
        await supabase.auth.getSession();

      if (session) {
        router.replace("/");
      }
    }

    checkSession();
  }, [router]);

  function clearStatus() {
    setMessage("");
    setError("");
  }

  function getRedirectUrl() {
    if (
      typeof window ===
      "undefined"
    ) {
      return "https://soffrittotech.com";
    }

    return window.location.origin;
  }

  async function loginWithGoogle() {
    try {
      clearStatus();
      setProviderLoading(
        "google"
      );

      const { error } =
        await supabase.auth
          .signInWithOAuth({
            provider: "google",
            options: {
              redirectTo:
                getRedirectUrl(),
            },
          });

      if (error) {
        throw error;
      }
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Google sign in failed."
      );

      setProviderLoading(null);
    }
  }

  async function loginWithMicrosoft() {
    try {
      clearStatus();
      setProviderLoading(
        "azure"
      );

      const { error } =
        await supabase.auth
          .signInWithOAuth({
            provider: "azure",
            options: {
              scopes: "email",
              redirectTo:
                getRedirectUrl(),
            },
          });

      if (error) {
        throw error;
      }
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Microsoft sign in failed."
      );

      setProviderLoading(null);
    }
  }

  async function handleEmailAuth(
    event: FormEvent
  ) {
    event.preventDefault();

    clearStatus();

    const cleanEmail =
      email.trim();

    if (!cleanEmail) {
      setError(
        "Enter your email address."
      );
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    try {
      setLoading(true);

      if (mode === "signup") {
        const {
          data,
          error,
        } =
          await supabase.auth
            .signUp({
              email: cleanEmail,
              password,
              options: {
                emailRedirectTo:
                  getRedirectUrl(),
              },
            });

        if (error) {
          throw error;
        }

        if (data.session) {
          router.replace("/");
          router.refresh();
          return;
        }

        setMessage(
          "Account created. Check your email if confirmation is required before signing in."
        );

        setMode("signin");
        setPassword("");

        return;
      }

      const { error } =
        await supabase.auth
          .signInWithPassword({
            email: cleanEmail,
            password,
          });

      if (error) {
        throw error;
      }

      router.replace("/");
      router.refresh();
    } catch (error: unknown) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : mode === "signup"
            ? "Account creation failed."
            : "Sign in failed."
      );
    } finally {
      setLoading(false);
    }
  }

  const busy =
    loading ||
    providerLoading !== null;

  return (
    <main className="mx-auto flex min-h-[calc(100vh-80px)] max-w-6xl items-center px-4 py-10 text-white md:px-8">
      <div className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-950 shadow-2xl lg:grid-cols-[0.9fr_1.1fr]">
        <section className="relative hidden overflow-hidden border-r border-white/10 bg-gradient-to-br from-orange-950/70 via-zinc-950 to-black p-12 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -left-28 -top-28 h-80 w-80 rounded-full bg-orange-500/15 blur-3xl" />

          <div className="relative">
            <div className="mb-8 flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-2xl">
                <img
                  src="/soffrittotech-dark.png"
                  alt="SoffrittoTech"
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <div className="text-2xl font-bold">
                  ST
                </div>

                <div className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-orange-400">
                  Culinary Lab
                </div>
              </div>
            </div>

            <h1 className="max-w-xl text-6xl font-bold leading-[0.95] tracking-tight">
              Cook.
              <br />
              Learn.
              <br />
              <span className="text-orange-400">
                Improve.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-lg leading-8 text-zinc-400">
              Build your personal recipe
              lab, capture every cook, and
              turn good dishes into great
              ones.
            </p>
          </div>

          <div className="relative mt-12 text-sm text-zinc-600">
            Sign in once. Keep cooking.
          </div>
        </section>

        <section className="p-6 sm:p-8 md:p-12">
          <div className="mx-auto max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded-xl">
                  <img
                    src="/soffrittotech-dark.png"
                    alt="SoffrittoTech"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div>
                  <div className="text-xl font-bold">
                    ST
                  </div>

                  <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-orange-400">
                    Culinary Lab
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs font-bold uppercase tracking-[0.25em] text-orange-400">
              Welcome
            </p>

            <h2 className="mt-2 text-4xl font-bold tracking-tight">
              Get cooking fast.
            </h2>

            <p className="mt-3 leading-7 text-zinc-400">
              Choose the quickest way
              into your SoffrittoTech account.
            </p>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={
                  loginWithGoogle
                }
                disabled={busy}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-4 font-bold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="text-lg font-bold">
                  G
                </span>

                {providerLoading ===
                "google"
                  ? "Connecting..."
                  : "Continue with Google"}
              </button>

              <button
                type="button"
                onClick={
                  loginWithMicrosoft
                }
                disabled={busy}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-zinc-900 px-5 py-4 font-bold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="grid grid-cols-2 gap-[2px]">
                  <span className="h-2.5 w-2.5 bg-[#f25022]" />
                  <span className="h-2.5 w-2.5 bg-[#7fba00]" />
                  <span className="h-2.5 w-2.5 bg-[#00a4ef]" />
                  <span className="h-2.5 w-2.5 bg-[#ffb900]" />
                </span>

                {providerLoading ===
                "azure"
                  ? "Connecting..."
                  : "Continue with Microsoft"}
              </button>
            </div>

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-zinc-800" />

              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-600">
                or use email
              </span>

              <div className="h-px flex-1 bg-zinc-800" />
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode(
                    "signin"
                  );
                  clearStatus();
                }}
                className={`rounded-lg px-4 py-3 text-sm font-bold transition ${
                  mode === "signin"
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode(
                    "signup"
                  );
                  clearStatus();
                }}
                className={`rounded-lg px-4 py-3 text-sm font-bold transition ${
                  mode === "signup"
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Create Account
              </button>
            </div>

            <form
              onSubmit={
                handleEmailAuth
              }
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-zinc-400"
                >
                  Email
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) =>
                    setEmail(
                      event.target
                        .value
                    )
                  }
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-orange-500"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-zinc-400"
                >
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  autoComplete={
                    mode === "signup"
                      ? "new-password"
                      : "current-password"
                  }
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) =>
                    setPassword(
                      event.target
                        .value
                    )
                  }
                  placeholder={
                    mode === "signup"
                      ? "At least 8 characters"
                      : "Your password"
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-orange-500"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-200">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm leading-6 text-green-200">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-orange-500 px-6 py-4 font-bold transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? mode ===
                    "signup"
                    ? "Creating Account..."
                    : "Signing In..."
                  : mode ===
                      "signup"
                    ? "Create Account"
                    : "Sign In"}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-6 text-zinc-600">
              Your session stays signed in
              on this device until you sign
              out or the session is otherwise
              ended.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}


