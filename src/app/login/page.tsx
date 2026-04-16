"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";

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
    <main
      className="editorial-canvas"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 400 }}>
        <h1
          style={{
            fontSize: CLAMP.secondary,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            lineHeight: 1,
            textAlign: "center",
            margin: "0 0 8px",
          }}
        >
          Build the Room
        </h1>
        <p
          style={{
            fontSize: RAMP.xs,
            color: COLORS.blue,
            opacity: 0.6,
            textAlign: "center",
            margin: "0 0 48px",
          }}
        >
          Private goal tracking
        </p>

        {sent ? (
          <div
            style={{
              padding: "16px 18px",
              border: `1px solid ${COLORS.blue}`,
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: RAMP.sm, fontWeight: 500, margin: 0 }}>
              Check your email for the login link.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoFocus
              style={{
                width: "100%",
                padding: "12px 14px",
                fontSize: RAMP.sm,
                lineHeight: 1.3,
              }}
            />
            {error && (
              <p style={{ fontSize: RAMP.xs, color: COLORS.blue, margin: 0 }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              style={{
                width: "100%",
                padding: "12px 16px",
                fontSize: RAMP.sm,
                fontWeight: 700,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
              }}
            >
              Send magic link
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
