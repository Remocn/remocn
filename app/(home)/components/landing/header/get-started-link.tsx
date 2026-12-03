"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useGetStartedHref } from "./get-started-href";

/**
 * A "Get started" link: to the introduction, or to installation when the
 * reader is already on the introduction. `data-destination` follows the
 * link for the `cta_clicked` event.
 */
export function GetStartedLink(
  props: Omit<ComponentProps<typeof Link>, "href">,
) {
  const href = useGetStartedHref();
  return <Link {...props} href={href} data-destination={href} />;
}
