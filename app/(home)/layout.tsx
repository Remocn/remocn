import type { ReactNode } from "react";
import { PageFrame } from "./components/page-frame";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <PageFrame>
      <main className="relative flex-1">{children}</main>
    </PageFrame>
  );
}
