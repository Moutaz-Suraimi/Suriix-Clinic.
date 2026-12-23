"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
const CHECK_INTERVAL_MS = 15 * 1000;
const STORAGE_KEY = "suriix-last-active-at";

interface IdleSessionGuardProps {
  loginPath: "/login" | "/admin/login";
}

/**
 * Automatically logs the user out and revokes the database session if they leave
 * the dashboard or remain inactive for 5 minutes.
 */
export function IdleSessionGuard({ loginPath }: IdleSessionGuardProps) {
  const router = useRouter();
  const loggingOutRef = useRef(false);
  const lastWriteRef = useRef(0);

  useEffect(() => {
    function readLastActive(): number {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? Number(raw) : NaN;
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed;
        }
      } catch {
        // Ignore storage errors
      }
      return Date.now();
    }

    function writeLastActive(ts: number) {
      try {
        window.localStorage.setItem(STORAGE_KEY, String(ts));
      } catch {
        // Ignore storage errors
      }
    }

    async function forceLogout() {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Redirect even if network failed
      }
      router.push(`${loginPath}?reason=idle`);
      router.refresh();
    }

    function checkExpired(): boolean {
      const last = readLastActive();
      if (Date.now() - last >= IDLE_TIMEOUT_MS) {
        void forceLogout();
        return true;
      }
      return false;
    }

    function markActivity() {
      if (loggingOutRef.current) return;
      // If already expired while away, do NOT extend — log out immediately.
      if (checkExpired()) return;

      const now = Date.now();
      if (now - lastWriteRef.current >= 5000) {
        lastWriteRef.current = now;
        writeLastActive(now);
      }
    }

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        markActivity();
      } else {
        writeLastActive(Date.now());
      }
    }

    function handlePageHide() {
      writeLastActive(Date.now());
    }

    // Initialize only if no recent timestamp exists (do not overwrite an expired away timestamp).
    if (!readLastActive()) {
      writeLastActive(Date.now());
    } else if (checkExpired()) {
      return;
    } else {
      const now = Date.now();
      lastWriteRef.current = now;
      writeLastActive(now);
    }

    const activityEvents: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];

    for (const evt of activityEvents) {
      window.addEventListener(evt, markActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pagehide", handlePageHide);

    const intervalId = window.setInterval(checkExpired, CHECK_INTERVAL_MS);

    return () => {
      for (const evt of activityEvents) {
        window.removeEventListener(evt, markActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pagehide", handlePageHide);
      window.clearInterval(intervalId);
    };
  }, [loginPath, router]);

  return null;
}
