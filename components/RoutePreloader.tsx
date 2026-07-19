"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const IMPORTANT_ROUTES = ["/discover", "/memory/create"];

export function RoutePreloader() {
  const router = useRouter();

  useEffect(() => {
    const preload = () => {
      for (const route of IMPORTANT_ROUTES) router.prefetch(route);
    };

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(preload, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }

    const id = setTimeout(preload, 400);
    return () => clearTimeout(id);
  }, [router]);

  return null;
}
