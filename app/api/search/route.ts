import { PUBLISHED_COMPONENTS } from "@/config/personal-library";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
    .get("query")
    ?.trim()
    .toLowerCase();
  if (!query) return Response.json([]);
  const words = query.split(/\s+/);
  return Response.json(
    PUBLISHED_COMPONENTS.filter((c) =>
      words.every((w) =>
        `${c.name} ${c.title} ${c.description} ${c.category}`
          .toLowerCase()
          .includes(w),
      ),
    ).flatMap((c) => [
      {
        id: c.name,
        type: "page",
        url: c.href,
        content: c.title,
        breadcrumbs: [c.category],
      },
      {
        id: `${c.name}:description`,
        type: "text",
        url: c.href,
        content: c.description,
      },
    ]),
  );
}
