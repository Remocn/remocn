"use client";

import {
  type InstallInStudioErrorCode,
  installInStudio,
  isInsideStudio,
  type StudioElementPayload,
  setStudioDragData,
  subscribeToCaptionStyleSelection,
} from "@remotion/studio-protocol";
import { Loader2Icon, XIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { useTrackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

type Status = "idle" | "pending" | "success" | "error";

type Failure = { code: InstallInStudioErrorCode; message: string };

/** Raised button on the dark player toolbar. */
const STUDIO_BUTTON =
  "flex h-[34px] shrink-0 cursor-pointer items-center rounded-control-sm border border-dark-border bg-dark-raised text-caption whitespace-nowrap text-[#fafafa] outline-none transition-colors duration-150 hover:bg-[#25282b] focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-default dark:border-hairline dark:bg-secondary dark:hover:bg-[#33363b]";

const GRIP_DOTS = [
  [9, 6],
  [15, 6],
  [9, 12],
  [15, 12],
  [9, 18],
  [15, 18],
] as const;

export function StudioActions({
  name,
  payload,
}: {
  name: string;
  payload: StudioElementPayload;
}) {
  const trackEvent = useTrackEvent();
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isEmbeddedInStudio, setIsEmbeddedInStudio] = useState<boolean | null>(
    null,
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const isCaptionPicker =
    isEmbeddedInStudio === true &&
    payload.element.isCaptionStyle === true &&
    new URLSearchParams(window.location.search).get(
      "remotion-studio-context",
    ) === "captions";
  const isSelected = isCaptionPicker && selectedSlug === payload.element.slug;
  useEffect(() => {
    if (!isCaptionPicker) return;
    return subscribeToCaptionStyleSelection(setSelectedSlug);
  }, [isCaptionPicker]);

  useLayoutEffect(() => {
    setIsEmbeddedInStudio(isInsideStudio());
  }, []);

  const handleInstall = async () => {
    if (status === "pending") return;
    setStatus("pending");
    setMessage(null);
    setFailure(null);
    trackEvent("studio_install_clicked", { component: name });
    const result = await installInStudio({ payload });
    trackEvent(
      "studio_install_result",
      result.success
        ? { component: name, ok: true }
        : { component: name, ok: false, reason: result.code },
    );
    if (result.success) {
      setStatus("success");
      setMessage(
        isCaptionPicker
          ? null
          : `Sent to Remotion Studio${result.target.projectName === null ? "" : ` (${result.target.projectName})`}.`,
      );
    } else {
      setStatus("error");
      setFailure({ code: result.code, message: result.message });
    }
  };

  const handleDragStart = (event: React.DragEvent) => {
    setStudioDragData({ dataTransfer: event.dataTransfer, payload });
    trackEvent("studio_drag_started", { component: name });
  };

  return (
    <div className="relative flex min-w-0 items-center gap-1">
      <output
        aria-live="polite"
        className="truncate text-mono text-dark-subtle max-md:sr-only"
      >
        {message}
      </output>
      {failure ? (
        <StudioFailureHint
          name={name}
          failure={failure}
          onClose={() => {
            setFailure(null);
            setStatus("idle");
          }}
        />
      ) : null}
      <button
        type="button"
        onClick={handleInstall}
        disabled={status === "pending"}
        aria-pressed={isCaptionPicker ? isSelected : undefined}
        className={cn(STUDIO_BUTTON, "gap-2 px-3 max-md:h-11 max-md:gap-[7px]")}
      >
        {status === "pending" ? (
          <Loader2Icon className="size-3.5 animate-spin motion-reduce:animate-[spin_2s_linear_infinite]" />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
            <path
              d="M7 4.5v15l12.5-7.5Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {isCaptionPicker
          ? isSelected
            ? "Update style"
            : "Use this style"
          : status === "success"
            ? "Sent to Remotion Studio"
            : "Add to Remotion Studio"}
      </button>
      {isEmbeddedInStudio === false ? (
        <button
          type="button"
          draggable
          onDragStart={handleDragStart}
          aria-label="Drag into Remotion Studio"
          title="Drag into Remotion Studio"
          className={cn(
            STUDIO_BUTTON,
            "w-[34px] cursor-grab justify-center text-dark-subtle active:cursor-grabbing max-md:hidden",
          )}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
            {GRIP_DOTS.map(([cx, cy]) => (
              <circle
                key={`${cx}-${cy}`}
                cx={cx}
                cy={cy}
                r="1.5"
                fill="currentColor"
              />
            ))}
          </svg>
        </button>
      ) : null}
    </div>
  );
}

/**
 * What to do when Studio didn't take the component: start Studio, or install
 * it with the shadcn command, which works without Studio. Stays until it is
 * closed or the next attempt, and shows on phones, where Studio never runs.
 */
function StudioFailureHint({
  name,
  failure,
  onClose,
}: {
  name: string;
  failure: Failure;
  onClose: () => void;
}) {
  const trackEvent = useTrackEvent();
  const command = `npx shadcn@latest add @remocn/${name}`;
  return (
    <div
      role="alert"
      className="absolute top-full right-0 z-20 mt-2 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5 rounded-control border border-dark-border bg-dark-raised p-3 text-caption text-[#fafafa] shadow-lg dark:border-hairline dark:bg-secondary"
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-pretty">
          {failure.code === "no-compatible-studio" ? (
            <>
              Remotion Studio isn’t running. Start it with{" "}
              <code className="font-mono">npx remotion studio</code> and try
              again, or install the component with this command:
            </>
          ) : (
            <>{failure.message} Or install the component with this command:</>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-m-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-control-sm text-dark-subtle outline-none hover:text-[#fafafa] focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
      <div className="flex items-center gap-2 max-md:flex-col max-md:items-stretch">
        <code className="min-w-0 flex-1 rounded-control-sm bg-dark-surface px-2.5 py-1.5 font-mono text-mono [overflow-wrap:break-word] dark:bg-surface">
          {command}
        </code>
        <CopyButton
          value={command}
          variant="light"
          onCopy={() =>
            trackEvent("install_command_copied", {
              component: name,
              package_manager: "npm",
              surface: "studio_hint",
            })
          }
        />
      </div>
    </div>
  );
}
