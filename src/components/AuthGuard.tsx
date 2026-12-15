"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { IS_DEMO, DEMO_USER } from "@/lib/demo";
import type { User, AuthChangeEvent, Session } from "@supabase/supabase-js";

export default function AuthGuard({
  children,
}: {
  children: (user: User) => React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(IS_DEMO ? (DEMO_USER as unknown as User) : null);
  const [ready, setReady] = useState(IS_DEMO);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (IS_DEMO) return;
    async function checkAuth() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push("/login");
      } else {
        setUser(data.user);
        setReady(true);
      }
    }
    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      if (!session?.user) {
        router.push("/login");
      } else {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [router, supabase.auth]);

  if (!ready || !user) {
    // Minimal breathing indicator instead of blank flash
    return (
      <div className="editorial-canvas min-h-screen flex items-center justify-center">
        <div
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor: "#0037FF",
            animation: "pulse-breathe 1.4s ease-in-out infinite",
          }}
        />
      </div>
    );
  }

  return <>{children(user)}</>;
}
