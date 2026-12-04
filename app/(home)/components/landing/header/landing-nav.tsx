"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { DOCS_MENU_HREF } from "@/config/docs-directory";
import type { NavLink } from "@/config/site";
import { cn } from "@/lib/utils";
import { NavBadge } from "../../header-nav";

const OPEN_DELAY = 60;
const CLOSE_DELAY = 140;

const canOpenMenu = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(min-width: 64rem) and (hover: hover)").matches;

type MenuState = {
  open: string | null;
  scheduleOpen: (href: string) => void;
  scheduleClose: (delay?: number) => void;
  cancelClose: () => void;
  openNow: (href: string) => void;
  closeNow: () => void;
};

const MenuContext = createContext<MenuState | null>(null);

function useMenu() {
  const value = useContext(MenuContext);
  if (!value)
    throw new Error("Landing nav parts must render inside LandingMenu");
  return value;
}

export function LandingMenu({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const clearTimers = useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (pathname) setOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      clearTimers();
      setOpen(null);
      // The panel turns inert as it closes, which would drop focus to <body>.
      if (document.activeElement?.closest("#landing-docs-menu")) {
        document
          .querySelector<HTMLElement>('[aria-controls="landing-docs-menu"]')
          ?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, clearTimers]);

  const value = useMemo<MenuState>(
    () => ({
      open,
      scheduleOpen: (href) => {
        if (!canOpenMenu()) return;
        clearTimers();
        if (open) setOpen(href);
        else openTimer.current = setTimeout(() => setOpen(href), OPEN_DELAY);
      },
      scheduleClose: (delay = CLOSE_DELAY) => {
        clearTimers();
        closeTimer.current = setTimeout(() => setOpen(null), delay);
      },
      cancelClose: () => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
        closeTimer.current = null;
      },
      openNow: (href) => {
        clearTimers();
        setOpen(href);
      },
      closeNow: () => {
        clearTimers();
        setOpen(null);
      },
    }),
    [open, clearTimers],
  );

  return (
    <MenuContext.Provider value={value}>
      <div className={className}>{children}</div>
    </MenuContext.Provider>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn(
        "size-3.5 shrink-0 transition-transform duration-200 ease-out",
        open && "rotate-180",
      )}
    >
      <path
        d="m6 9 6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ITEM =
  "relative flex h-(--hdr-item-h) items-center gap-1.5 rounded-(--hdr-item-r) px-(--hdr-pad) text-ui outline-none transition-[color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-primary";
const RAISED =
  "bg-surface font-medium text-foreground shadow-[0_0_0_1px_#0E10120D,0_1px_3px_#0E10121A] dark:shadow-[0_0_0_1px_#FFFFFF12]";

export function LandingNav({
  links,
  className,
}: {
  links: NavLink[];
  className?: string;
}) {
  const menu = useMenu();
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      onMouseEnter={menu.cancelClose}
      onMouseLeave={() => menu.scheduleClose()}
      className={cn("relative flex items-center", className)}
    >
      {links.map((link) => {
        const hasMenu = link.href === DOCS_MENU_HREF;
        const isOpen = hasMenu && menu.open === link.href;
        const prefix = link.current === undefined ? link.href : link.current;
        const current =
          !link.external &&
          prefix !== null &&
          pathname !== "/" &&
          pathname.startsWith(prefix);
        const faded = menu.open !== null && !isOpen;
        const isSponsors = link.href === "/sponsors";
        return (
          <Link
            key={link.href}
            href={link.href}
            data-pill="nav"
            data-pill-metal={isSponsors ? "" : undefined}
            onMouseEnter={() => {
              if (hasMenu) menu.scheduleOpen(link.href);
              else menu.scheduleClose(100);
            }}
            onKeyDown={(event) => {
              if (!hasMenu) return;
              if (event.key === "ArrowDown" || event.key === " ") {
                event.preventDefault();
                menu.openNow(link.href);
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLElement>(
                      "#landing-docs-menu [data-menu-link]",
                    )
                    ?.focus(),
                );
              }
            }}
            onClick={menu.closeNow}
            aria-haspopup={hasMenu ? "true" : undefined}
            aria-expanded={hasMenu ? isOpen : undefined}
            aria-controls={hasMenu ? "landing-docs-menu" : undefined}
            aria-current={current ? "page" : undefined}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noreferrer" : undefined}
            className={cn(
              ITEM,
              current
                ? RAISED
                : isOpen
                  ? "text-foreground"
                  : faded
                    ? "text-muted-foreground"
                    : "text-foreground-nav",
              hasMenu && "pr-3",
            )}
          >
            <span className="relative z-10">{link.label}</span>
            {hasMenu && <Chevron open={isOpen} />}
            {link.badge && <NavBadge>{link.badge}</NavBadge>}
          </Link>
        );
      })}
    </nav>
  );
}

export function LandingMenuPanel({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const menu = useMenu();
  const reduced = useReducedMotion() ?? false;
  const open = menu.open === href;

  return (
    <nav
      aria-label="Docs"
      inert={!open}
      onMouseEnter={menu.cancelClose}
      onMouseLeave={() => menu.scheduleClose()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          menu.scheduleClose(0);
        }
      }}
      className={cn(
        "absolute inset-x-4 top-full z-50 pt-2.5 max-lg:hidden md:inset-x-10 xl:inset-x-0",
        open
          ? "visible"
          : "pointer-events-none invisible [transition:visibility_0s_linear_160ms]",
      )}
    >
      <motion.div
        id="landing-docs-menu"
        initial={false}
        animate={open ? "open" : "closed"}
        variants={{
          // Transform strings so the open/close runs off the main thread.
          open: {
            opacity: 1,
            transform: "translateY(0px) scale(1)",
            transition: reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 520, damping: 40, mass: 0.7 },
          },
          closed: {
            opacity: 0,
            transform: "translateY(-6px) scale(0.985)",
            transition: reduced
              ? { duration: 0 }
              : { duration: 0.14, ease: [0.23, 1, 0.32, 1] },
          },
        }}
        className="origin-top rounded-panel bg-surface p-3 shadow-[0_0_0_1px_#0E10120F,0_24px_60px_#0E10121F] dark:shadow-[0_0_0_1px_#FFFFFF12,0_24px_60px_#00000080]"
      >
        {children}
      </motion.div>
    </nav>
  );
}
