"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUser(user);
      setFullName(
        user.user_metadata?.full_name || ""
      );
      setAvatarUrl(
        user.user_metadata?.avatar_url || ""
      );
    }

    loadUser();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function sendPasswordReset() {
    if (!user?.email) return;

    const { error } =
      await supabase.auth.resetPasswordForEmail(
        user.email,
        {
          redirectTo:
            "https://soffrittotech.com/reset-password",
        }
      );

    if (error) {
      alert(error.message);
      return;
    }

    alert("Password reset email sent.");
  }

  async function saveProfile() {
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        avatar_url: avatarUrl,
      },
    });

    if (error) {
      alert(error.message);
      return;
    }

    alert("Profile updated.");
  }

  return (
    <main className="mx-auto max-w-4xl px-8 py-12 text-white">

      <h1 className="mb-8 text-5xl font-bold">
        Profile
      </h1>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

        <div className="mb-8 flex items-center gap-6">

          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Profile"
              className="h-24 w-24 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-orange-500 text-4xl">
              ðŸ‘¤
            </div>
          )}

          <div>
            <p className="text-zinc-500">
              Signed In As
            </p>

            <p className="text-xl">
              {user?.email}
            </p>
          </div>

        </div>

        <div className="space-y-6">

          <input
            value={fullName}
            onChange={(e) =>
              setFullName(e.target.value)
            }
            placeholder="Full Name"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />

          <input
            value={avatarUrl}
            onChange={(e) =>
              setAvatarUrl(e.target.value)
            }
            placeholder="Avatar Image URL"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 p-4"
          />

          <button
            onClick={saveProfile}
            className="w-full rounded-xl bg-orange-500 px-6 py-4 font-semibold"
          >
            Save Profile
          </button>

          <button
            onClick={sendPasswordReset}
            className="w-full rounded-xl border border-zinc-700 px-6 py-4"
          >
            Send Password Reset Email
          </button>

          <button
            onClick={logout}
            className="w-full rounded-xl bg-red-600 px-6 py-4 font-semibold"
          >
            Sign Out
          </button>

        </div>

      </div>

    </main>
  );
}
