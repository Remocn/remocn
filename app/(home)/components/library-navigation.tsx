"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LIBRARY_NAV } from "@/config/personal-library";
import { cn } from "@/lib/utils";

export function LibraryNavigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="flex items-center gap-1">
      {LIBRARY_NAV.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              active
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
