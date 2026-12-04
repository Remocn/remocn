"use client";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { type CSSProperties, useState, useSyncExternalStore } from "react";
import type { ChangeSource } from "@/lib/analytics";
import type { ControlConfig, ControlType } from "@/lib/customizer-config";
import { cn } from "@/lib/utils";
import { BooleanControl } from "./blocks/controls/boolean-control";
import { ColorControl } from "./blocks/controls/color-control";
import { ListControl } from "./blocks/controls/list-control";
import { NumberControl } from "./blocks/controls/number-control";
import { SelectControl } from "./blocks/controls/select-control";
import { SliderControl } from "./blocks/controls/slider-control";
import { LONG_TEXT, TextControl } from "./blocks/controls/text-control";

type Group = { id: "content" | "timing" | "style"; title: string };

const GROUPS: Group[] = [
  { id: "content", title: "Content" },
  { id: "timing", title: "Timing" },
  { id: "style", title: "Style" },
];

/** Keys or labels that describe when and how fast things move. */
const TIMING =
  /speed|frame|duration|delay|interval|accelerat|stagger|hold|loop|timing|tempo|\((?:ms|s)\)|seconds|fps|pause/i;

function groupOf(key: string, ctrl: ControlType): Group["id"] {
  if (ctrl.type === "text" || ctrl.type === "list") return "content";
  if (TIMING.test(key) || TIMING.test(ctrl.label)) return "timing";
  return "style";
}

const isLong = (ctrl: ControlType) =>
  (ctrl.type === "text" && ctrl.default.length > LONG_TEXT) ||
  (ctrl.type === "list" && ctrl.default.join("").length > LONG_TEXT);

/**
 * Flex slot per control. Short copy is sized to its label and value so it
 * never truncates, word lists take the slack, transcripts get their own row.
 */
function slot(ctrl: ControlType): {
  className?: string;
  style?: CSSProperties;
} {
  if (isLong(ctrl)) return { className: "basis-full" };
  if (ctrl.type === "list") return { className: "flex-[3_1_260px]" };
  if (ctrl.type === "text" && ctrl.default.length > 40) {
    return { className: "flex-[3_1_260px]" };
  }
  if (ctrl.type === "text") {
    const width = (ctrl.label.length + ctrl.default.length) * 7 + 40;
    return { style: { flex: `1 1 ${width}px` } };
  }
  if (ctrl.type === "select" || ctrl.type === "font") {
    const longest = Math.max(...ctrl.options.map((option) => option.length));
    const width = (ctrl.label.length + longest) * 7.5 + 64;
    return { style: { flex: `1 1 ${Math.max(width, 160)}px` } };
  }
  return { className: "flex-[1_1_160px]" };
}

/** Phones collapse every group but the first until the reader opens one. */
const PHONE = "(max-width: 767px)";
function usePhone() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

function Control({
  id,
  ctrl,
  value,
  onChange,
}: {
  id: string;
  ctrl: ControlType;
  value: unknown;
  onChange: (value: unknown, source?: ChangeSource) => void;
}) {
  switch (ctrl.type) {
    case "number":
      return (
        <SliderControl
          label={ctrl.label}
          value={value as number}
          min={ctrl.min}
          max={ctrl.max}
          step={ctrl.step}
          onChange={onChange}
        />
      );
    case "number-input":
      return (
        <NumberControl
          id={id}
          label={ctrl.label}
          value={value as number}
          min={ctrl.min}
          max={ctrl.max}
          step={ctrl.step}
          onChange={onChange}
        />
      );
    case "select":
    case "font":
      return (
        <SelectControl
          id={id}
          label={ctrl.label}
          value={value as string}
          options={ctrl.options}
          onChange={onChange}
        />
      );
    case "boolean":
      return (
        <BooleanControl
          id={id}
          label={ctrl.label}
          value={value as boolean}
          onChange={onChange}
        />
      );
    case "color":
      return (
        <ColorControl
          id={id}
          label={ctrl.label}
          value={value as string}
          auto={ctrl.default === ""}
          onChange={onChange}
        />
      );
    case "list":
      return (
        <ListControl
          id={id}
          label={ctrl.label}
          value={value as string[]}
          fallback={ctrl.default}
          min={ctrl.min}
          max={ctrl.max}
          onChange={onChange}
        />
      );
    case "text":
      return (
        <TextControl
          id={id}
          label={ctrl.label}
          value={value as string}
          long={isLong(ctrl)}
          onChange={onChange}
        />
      );
    default: {
      // Compile-time exhaustiveness: adding a new ControlType errors here.
      const _exhaustive: never = ctrl;
      void _exhaustive;
      return null;
    }
  }
}

function GroupChevron({ open, auto }: { open: boolean; auto: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn(
        "size-3 shrink-0 text-white/40 transition-transform duration-150 max-md:size-3.5",
        !open && "-rotate-90",
        auto && "max-md:-rotate-90",
      )}
    >
      <path
        d="M6 9l6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Compact density for tight hosts (Remotion Studio's caption picker): shorter
// tiles and smaller type. Scoped through the `customizer-control` hook so
// every control type follows, and it outranks the phone sizes the narrow
// Studio panel would otherwise pick up.
const COMPACT = [
  "[&_.customizer-control]:h-7 [&_.customizer-control]:gap-2 [&_.customizer-control]:rounded-[8px] [&_.customizer-control]:px-2.5 [&_.customizer-control]:text-xs [&_.customizer-control]:leading-4 [&_.customizer-control]:whitespace-nowrap",
  "[&_.customizer-control_input]:text-xs",
  // The swatch already shows the colour; the hex would crowd out the label.
  "[&_.customizer-control:has([data-slot=color-picker-swatch])_.tabular-nums]:hidden",
].join(" ");

/**
 * Every prop the preview honours, grouped by intent (content, timing, style)
 * into collapsible sections. Controls flow three to a row on desktop and
 * stack on phones; long text takes a full row. The compact density drops the
 * groups for one dense grid that fits a small fixed panel.
 */
export function ComponentCustomizer({
  controls,
  values,
  onChange,
  density = "default",
}: {
  controls: ControlConfig;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown, source?: ChangeSource) => void;
  density?: "default" | "compact";
}) {
  const phone = usePhone();
  const [open, setOpen] = useState<Partial<Record<Group["id"], boolean>>>({});

  if (density === "compact") {
    return (
      <div
        className={cn(
          "grid grid-cols-1 gap-1.5 @min-[280px]:grid-cols-2",
          COMPACT,
        )}
      >
        {Object.entries(controls).map(([key, ctrl]) => (
          <div
            key={key}
            data-control={key}
            className={cn(
              "min-w-0 scroll-mb-44 rounded-tile transition-shadow duration-200 data-agent-active:ring-[1.5px] data-agent-active:ring-primary-bright data-agent-active:ring-offset-0 motion-reduce:transition-none",
              isLong(ctrl) && "col-span-full",
            )}
          >
            <Control
              id={`ctrl-${key}`}
              ctrl={ctrl}
              value={values[key]}
              onChange={(value, source) => onChange(key, value, source)}
            />
          </div>
        ))}
      </div>
    );
  }

  const groups = GROUPS.map((group) => ({
    ...group,
    entries: Object.entries(controls).filter(
      ([key, ctrl]) => groupOf(key, ctrl) === group.id,
    ),
  })).filter((group) => group.entries.length > 0);

  return (
    <div className="flex flex-col">
      {groups.map((group, index) => {
        const chosen = open[group.id];
        // Undecided groups follow the layout: open on desktop, first-only on phones.
        const autoCollapsed = chosen === undefined && index > 0;
        const expanded = chosen ?? !(phone && index > 0);
        return (
          <section
            key={group.id}
            aria-label={group.title}
            className={cn(
              "flex flex-col max-md:gap-1.5",
              index > 0 && "border-t border-white/6",
            )}
          >
            <Collapsible
              open={expanded}
              onOpenChange={(next) =>
                setOpen((prev) => ({ ...prev, [group.id]: next }))
              }
              className="contents"
            >
              <CollapsibleTrigger className="flex h-9 shrink-0 scroll-mb-44 cursor-pointer items-center justify-between rounded-tile px-0.5 data-agent-active:text-[#fafafa] data-agent-active:ring-[1.5px] data-agent-active:ring-primary-bright text-caption leading-[17px] font-semibold text-white/70 outline-none hover:text-[#fafafa] focus-visible:ring-2 focus-visible:ring-white/40 max-md:h-11 max-md:px-1.5 max-md:text-small max-md:leading-[18px]">
                {group.title}
                <GroupChevron open={chosen ?? true} auto={autoCollapsed} />
              </CollapsibleTrigger>
              {/* Before hydration a phone still renders every group open;
                  the class keeps the later ones shut until state catches up. */}
              <CollapsiblePanel
                keepMounted
                className={cn(
                  "flex flex-wrap gap-1.5 pb-2",
                  autoCollapsed && "max-md:hidden",
                )}
              >
                {group.entries.map(([key, ctrl]) => {
                  const { className, style } = slot(ctrl);
                  return (
                    <div
                      key={key}
                      data-control={key}
                      style={style}
                      className={cn(
                        "min-w-0 max-md:basis-full! scroll-mb-44 rounded-tile transition-shadow duration-200 data-agent-active:ring-[1.5px] data-agent-active:ring-primary-bright data-agent-active:ring-offset-0 motion-reduce:transition-none",
                        className,
                      )}
                    >
                      <Control
                        id={`ctrl-${key}`}
                        ctrl={ctrl}
                        value={values[key]}
                        onChange={(value, source) =>
                          onChange(key, value, source)
                        }
                      />
                    </div>
                  );
                })}
              </CollapsiblePanel>
            </Collapsible>
          </section>
        );
      })}
    </div>
  );
}
