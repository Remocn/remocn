"use client";

import { landingButtonVariants } from "@/app/(home)/components/landing/ui/landing-button";
import { cn } from "@/lib/utils";

/**
 * Route error boundary for the whole site below the root layout: a render
 * failure in a page swaps this in place of the page (header and navigation
 * stay mounted) instead of blanking the app shell, and "Try again" retries
 * the segment without a full reload.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 py-16 text-center">
      <h1 className="text-2xl font-medium tracking-title text-foreground">
        Something went wrong
      </h1>
      <p className="max-w-md text-base text-muted-foreground">
        This page hit an error. Trying again re-renders it in place; if it keeps
        failing, the digest below identifies the error in reports.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className={cn(landingButtonVariants({ variant: "ink" }))}
      >
        Try again
      </button>
      {error.digest && (
        <p className="font-mono text-xs text-muted-foreground">
          {error.digest}
        </p>
      )}
    </main>
  );
}
