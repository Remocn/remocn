import { cn } from "@/lib/utils";

export function NavBadge({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-tag bg-primary-tint px-1.5 py-0.5 text-micro font-medium text-primary-strong",
        className,
      )}
    >
      {children}
    </span>
  );
}
