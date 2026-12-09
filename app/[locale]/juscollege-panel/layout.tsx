import type { ReactNode } from "react";

/** The site turns dark for phones in dark mode; these screens are designed on white, so keep them readable. */
export default function Layout({ children }: { children: ReactNode }) {
  return <div className="min-h-[70vh] bg-white text-[#0a192f]">{children}</div>;
}
