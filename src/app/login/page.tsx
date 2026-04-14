"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const supabase = createClient();

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!email.trim()) return;
    setError("");

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (authError) {
      setError(authError.message);
    } else {
      setSent(true);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-4xl font-bold text-text mb-2 text-center">
          Build the Room
        </h1>
        <p className="text-dim text-sm text-center mb-12">
          Private goal tracking
        </p>

        {sent ? (
          <div className="bento-card bg-daily text-card-text text-center">
            <p className="text-sm font-medium">Check your email for the login link.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 dark-form">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-4 py-3 text-sm rounded-xl"
              autoFocus
            />
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 text-sm font-bold rounded-xl transition-transform duration-150 active:scale-[0.98]"
              style={{ backgroundColor: "#FFE500", color: "#1a1a1a" }}
            >
              Send magic link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
