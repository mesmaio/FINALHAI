import type { ReactNode } from "react";
import Image from "next/image";
import { DotTitle } from "@/components/DotTitle";
import { Sky } from "@/components/Sky";

/**
 * The first screen of an inner page: the home page's sky, title and Takshashila.
 * Give it two blocks, for the left and right under the title.
 */
export function PageTop({
  title,
  onInk = false,
  background,
  children,
}: {
  title: ReactNode;
  /** The next section is `ink`. */
  onInk?: boolean;
  /** An image that fills the screen behind the text, in place of the sky and Takshashila. */
  background?: string | null;
  children: ReactNode;
}) {
  return (
    <section className={`hero intro ${background ? "ink backed" : "day"}${onInk ? " on-dusk" : ""}`}>
      {background && <Image className="backdrop" src={background} alt="" fill preload sizes="100vw" />}
      <div className="wrap hero-stack">
        <DotTitle>{title}</DotTitle>
        <div className="facts">{children}</div>
        {!background && <Sky />}
      </div>
    </section>
  );
}
