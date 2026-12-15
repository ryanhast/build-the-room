"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { IS_DEMO } from "@/lib/demo";
import { COLORS, TYPE } from "@/lib/type-scale";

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
            ...TYPE.display,
            
            letterSpacing: "-0.02em",
            textAlign: "center",
            margin: "0 0 8px",
          }}
        >
          Terror Reduction
        </h1>
        <p
          style={{
            ...TYPE.caption,
            color: COLORS.blue,
            textAlign: "center",
            margin: "0 0 48px",
          }}
        >
          Private goal tracking
        </p>

        {IS_DEMO ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Link
              href="/"
              style={{
                width: "100%",
                padding: "12px 16px",
                ...TYPE.body,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
                textAlign: "center",
                textDecoration: "none",
                display: "block",
              }}
            >
              Enter demo
            </Link>
            <p style={{ ...TYPE.caption, color: COLORS.blue, margin: 0, textAlign: "center" }}>
              Sample data, no backend. Nothing you change here persists.
            </p>
          </div>
        ) : sent ? (
          <div
            style={{
              padding: "16px 18px",
              border: `1px solid ${COLORS.blue}`,
              textAlign: "center",
            }}
          >
            <p style={{ ...TYPE.body, margin: 0 }}>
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
                ...TYPE.body,
              }}
            />
            {error && (
              <p style={{ ...TYPE.caption, color: COLORS.blue, margin: 0 }}>
                {error}
              </p>
            )}
            <button
              type="submit"
              style={{
                width: "100%",
                padding: "12px 16px",
                ...TYPE.body,
                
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
