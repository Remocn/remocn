"use client";

import { usePathname } from "next/navigation";

const INTRODUCTION = "/docs/getting-started/introduction";
const INSTALLATION = "/docs/getting-started/installation";

/**
 * Where "Get started" leads: the introduction, or the next step once the
 * reader is already on it.
 */
export function useGetStartedHref(): string {
  return usePathname() === INTRODUCTION ? INSTALLATION : INTRODUCTION;
}
