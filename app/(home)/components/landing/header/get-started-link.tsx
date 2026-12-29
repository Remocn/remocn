"use client";

import type { ComponentProps } from "react";
import { IntentLink } from "@/components/intent-link";
import { useGetStartedHref } from "./get-started-href";

/**
 * A "Get started" link: to the introduction, or to installation when the
 * reader is already on the introduction. `data-destination` follows the
 * link for the `cta_clicked` event.
 */
export function GetStartedLink(
  props: Omit<ComponentProps<typeof IntentLink>, "href">,
) {
  const href = useGetStartedHref();
  return <IntentLink {...props} href={href} data-destination={href} />;
}
