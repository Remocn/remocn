"use client";

import { useEffect, useRef, useState } from "react";
import { IntentLink } from "@/components/intent-link";
import type { OpenSponsorSlot, Sponsor } from "@/config/sponsors";
import { cn } from "@/lib/utils";
import { Swap } from "../../ui/swap";
import { useWatched } from "../../ui/use-near";
import { CELL } from "./sponsor-cells";
import { SponsorLogo } from "./sponsor-logo";

const STEP_MS = 2400;
const WAVE_S = 0.125;

export type CarouselItem = Sponsor | OpenSponsorSlot;

function dealColumns(items: CarouselItem[], count: number) {
  return Array.from({ length: count }, (_, column) =>
    items.filter((_, index) => index % count === column),
  );
}

/** An unsold slot: links to /sponsors in the same cell a logo would fill. */
function OpenSlot() {
  return (
    <span className="text-small whitespace-nowrap text-muted-foreground lg:text-ui">
      Your logo here
    </span>
  );
}

export function SponsorCarousel({
  items,
  cellClassNames,
}: {
  items: CarouselItem[];
  cellClassNames: string[];
}) {
  const columns = dealColumns(items, cellClassNames.length);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const firstCell = useRef<HTMLAnchorElement>(null);
  const watched = useWatched(firstCell);

  useEffect(() => {
    if (held || !watched) return;
    const timer = setInterval(() => setStep((value) => value + 1), STEP_MS);
    return () => clearInterval(timer);
  }, [held, watched]);

  return columns.map((column, index) => {
    const item = column[step % column.length];
    const open = "open" in item;
    return (
      <IntentLink
        key={column[0].id}
        ref={index === 0 ? firstCell : undefined}
        href={open ? "/sponsors" : item.website}
        target={open ? undefined : "_blank"}
        rel={open ? undefined : "noreferrer"}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        className={cn(
          CELL,
          "relative h-[78px] overflow-clip lg:h-24",
          cellClassNames[index],
        )}
      >
        <Swap
          value={item}
          duration={0.5}
          delay={index * WAVE_S}
          className="flex items-center justify-center"
          leavingClassName="absolute inset-0"
        >
          {(shown) =>
            "open" in shown ? <OpenSlot /> : <SponsorLogo sponsor={shown} />
          }
        </Swap>
      </IntentLink>
    );
  });
}
