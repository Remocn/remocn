import Link from "next/link";
import type { ReactNode } from "react";
import { LIBRARY_NAME } from "@/config/personal-library";
import { LibraryNavigation } from "./library-navigation";
import { ThemeToggle } from "./theme-toggle";
export function SiteHeader({
  mobileAction,
}: {
  mobileAction?: ReactNode;
} = {}) {
  return (
    <header data-site-header className="relative z-40 overflow-x-clip">
      <div className="mx-auto flex w-full max-w-(--docs-frame) flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-10 lg:pt-7 xl:px-(--docs-gutter)">
        <div className="flex flex-wrap items-center gap-5 rounded-capsule bg-capsule px-5 py-2">
          <Link
            href="/docs/typography"
            className="text-lg font-semibold tracking-tight"
          >
            {LIBRARY_NAME}
          </Link>
          <LibraryNavigation />
        </div>
        <div className="flex items-center gap-2 rounded-capsule bg-capsule p-2">
          {mobileAction}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
