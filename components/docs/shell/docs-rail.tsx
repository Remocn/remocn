import Link from "next/link";
import {
  PERSONAL_CATEGORIES,
  PUBLISHED_COMPONENTS,
} from "@/config/personal-library";

function OwnLibrary() {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-caption text-muted-foreground">
        My components · {PUBLISHED_COMPONENTS.length}
      </p>
      {PERSONAL_CATEGORIES.map((category) => (
        <section key={category.slug}>
          <Link href={`/docs/${category.slug}`} className="text-sm font-medium">
            {category.title}
          </Link>
          <div className="mt-2 flex flex-col gap-2">
            {PUBLISHED_COMPONENTS.filter((c) =>
              c.href.startsWith(`/docs/${category.slug}/`),
            ).map((c) => (
              <Link
                key={c.name}
                href={c.href}
                className="text-caption leading-5 text-muted-foreground hover:text-foreground"
              >
                {c.title}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
export function DocsRail() {
  return (
    <div className="hidden w-(--docs-rail) shrink-0 xl:block">
      <div
        data-docs-rail
        className="sticky top-0 flex max-h-svh flex-col gap-7 overflow-y-auto pt-10 pb-10 pl-8"
      >
        <OwnLibrary />
      </div>
    </div>
  );
}
export function RailCards() {
  return (
    <div className="mt-8 rounded-card border border-hairline p-5 xl:hidden">
      <OwnLibrary />
    </div>
  );
}
