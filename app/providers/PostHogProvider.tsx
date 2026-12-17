"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Jangan muat / track PostHog di halaman Admin Panel
    if (window.location.pathname.includes("/admin")) return;

    const phKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!phKey) return;

    const initPostHog = () => {
      posthog.init(phKey, {
        api_host: "/ingest",
        ui_host: "https://us.posthog.com",
        person_profiles: "identified_only",
        capture_pageview: false,
      });
      setIsInitialized(true);
    };

    // Tunda inisialisasi ke waktu idle browser agar tidak membebani hydration awal
    if ("requestIdleCallback" in window) {
      const id = (window as any).requestIdleCallback(initPostHog, { timeout: 2000 });
      return () => (window as any).cancelIdleCallback?.(id);
    } else {
      const timer = setTimeout(initPostHog, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <PHProvider client={posthog}>
      {isInitialized && (
        <Suspense fallback={null}>
          <PostHogPageView />
        </Suspense>
      )}
      {children}
    </PHProvider>
  );
}

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || pathname.includes("/admin")) return;
    let url = window.origin + pathname;
    if (searchParams?.toString()) {
      url = `${url}?${searchParams.toString()}`;
    }
    posthog.capture("$pageview", {
      $current_url: url,
    });
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest?.("[data-posthog-event]");
      if (el) {
        const eventName = el.getAttribute("data-posthog-event");
        if (eventName) {
          posthog.capture(eventName);
        }
      }
    };

    document.addEventListener("click", handleGlobalClick, { passive: true });
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  return null;
}
