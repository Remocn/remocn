import { notFound, redirect } from "next/navigation";
import { PUBLISHED_COMPONENTS } from "@/config/personal-library";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = PUBLISHED_COMPONENTS.find((c) => c.name === slug);
  if (!item) notFound();
  redirect(item.href);
}
