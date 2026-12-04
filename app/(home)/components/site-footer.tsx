import Link from "next/link";
import { LIBRARY_NAME, LIBRARY_NAV } from "@/config/personal-library";
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border py-8">
      <div className="landing-container flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>{LIBRARY_NAME} · Built on Remotion</p>
        <nav aria-label="Footer" className="flex gap-6">
          {LIBRARY_NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
