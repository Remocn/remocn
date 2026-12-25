"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { whenLoaded } from "@/lib/when-idle";

/** Leaves the first seconds to the page itself and to the visitor's scroll. */
const SETTLE_MS = 3000;

/**
 * Fetches one more page when this one has nothing left to do: the most likely
 * next one. It brings the scripts of the docs, so any of their pages opens
 * without a wait, on a phone too, where a tap gives no warning.
 */
export function PrefetchLater({ href }: { href: string }) {
  const router = useRouter();

  useEffect(() => {
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    if (connection?.saveData) return;
    let timer = 0;
    const cancel = whenLoaded(() => {
      timer = window.setTimeout(() => router.prefetch(href), SETTLE_MS);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, [router, href]);

  return null;
}
