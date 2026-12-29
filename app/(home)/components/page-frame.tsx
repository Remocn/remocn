import type { ReactNode } from "react";
import { PageShell } from "./page-shell";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/**
 * Next puts the 404 page into the data of every page, at each level that can
 * show it. React writes an element it has already written as a reference, so
 * the header with its menus and the footer are sent once as long as every
 * frame holds these very elements.
 */
const HEADER = <SiteHeader />;
const FOOTER = <SiteFooter />;

/** A page of the site between the header and the footer. */
export function PageFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <PageShell className={className}>
      {HEADER}
      {children}
      {FOOTER}
    </PageShell>
  );
}
