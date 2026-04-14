"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function HomeNav() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div
      className="sticky top-0 z-40"
      style={{
        backgroundColor: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      <div className="max-w-[720px] mx-auto px-4 py-3 flex items-center gap-3">
        <Link
          href="/"
          aria-label="Home"
          className={`w-10 h-10 flex items-center justify-center rounded-[10px] transition-colors ${
            isHome ? "bg-[#1a1a1a]" : "bg-[#1a1a1a] hover:bg-[#222]"
          }`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke={isHome ? "#c4a46c" : "#777"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </Link>
        <Link
          href="/"
          className="text-[11px] font-semibold uppercase tracking-[0.12em] text-dim hover:text-text transition-colors"
        >
          Build the Room
        </Link>
      </div>
    </div>
  );
}
