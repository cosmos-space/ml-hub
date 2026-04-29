"use client";

import { useEffect } from "react";

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("user_theme");
    const theme = saved || "slate_galaxy";
    document.body.dataset.theme = theme;
  }, []);

  return <>{children}</>;
}
