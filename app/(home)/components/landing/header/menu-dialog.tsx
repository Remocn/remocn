"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** As long as the panel's own transition. */
const LEAVE_MS = 200;

/**
 * A full-screen menu in the browser's own modal dialog, which keeps focus in
 * the menu and the page behind it inert. Whatever carries `data-menu-close`
 * closes it.
 */
export function MenuDialog({
  icon,
  triggerClassName,
  children,
}: {
  icon: ReactNode;
  triggerClassName?: string;
  children: ReactNode;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tapped = useRef(false);
  const [open, setOpen] = useState(false);

  const show = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // It opens on its first link, and after a tap Safari would draw a focus
    // ring there.
    if (tapped.current) dialog.focus();
    // Laid out closed once, or there is nothing to move from.
    dialog.getBoundingClientRect();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) {
      const gone = setTimeout(() => dialogRef.current?.close(), LEAVE_MS);
      return () => clearTimeout(gone);
    }
    const page = document.documentElement.style;
    page.overflow = "hidden";
    page.scrollbarGutter = "stable";
    return () => {
      page.overflow = "";
      page.scrollbarGutter = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={triggerClassName}
        onPointerDown={(event) => {
          tapped.current = event.pointerType === "touch";
        }}
        onKeyDown={() => {
          tapped.current = false;
        }}
        onClick={show}
      >
        {icon}
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter on the links and buttons in it comes as a click too */}
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        tabIndex={-1}
        className={cn(
          "fixed inset-0 z-50 size-full max-h-none max-w-none flex-col bg-background bg-clip-padding text-sm text-popover-foreground outline-none transition-[opacity,translate] duration-200 ease-in-out open:flex backdrop:bg-black/30 backdrop:backdrop-blur-sm backdrop:transition-opacity backdrop:duration-150",
          !open && "translate-x-10 opacity-0 backdrop:opacity-0",
        )}
        onClick={(event) => {
          if ((event.target as Element).closest("[data-menu-close]")) {
            setOpen(false);
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus({ preventScroll: true });
        }}
      >
        {children}
      </dialog>
    </>
  );
}
