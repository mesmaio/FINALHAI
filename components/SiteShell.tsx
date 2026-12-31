import type { ReactNode } from "react";
import { Depth } from "@/components/Depth";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

/** Each page has its own shell: Next.js keeps earlier pages in the document, hidden, so scripts must look only inside theirs. */
export function SiteShell({ inner = false, children }: { inner?: boolean; children: ReactNode }) {
  return (
    <div className="site">
      <Header />
      <main tabIndex={-1} className={inner ? "page" : undefined}>
        {children}
      </main>
      <Footer />
      <Depth />
    </div>
  );
}
