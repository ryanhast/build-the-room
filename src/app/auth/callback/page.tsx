"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function AuthCallback() {
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    // Handle both PKCE (code in query) and implicit (token in hash)
    const handleAuth = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      }

      // Check if we have a session now (either from code exchange or hash tokens)
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        router.replace("/");
      } else {
        // Wait a moment for hash-based auth to resolve
        setTimeout(async () => {
          const { data: { session: retrySession } } = await supabase.auth.getSession();
          if (retrySession) {
            router.replace("/");
          } else {
            router.replace("/login");
          }
        }, 1000);
      }
    };

    handleAuth();
  }, [router, supabase]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-dim text-[15px]">Signing in...</p>
    </div>
  );
}
