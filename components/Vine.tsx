/**
 * One piece of the lotus vine that runs down the home page, behind the words. It comes in from the section above, goes
 * down the margin on one side and crosses over into the next section, so each section must take the other side.
 * The size is in app/globals.css. The colours follow the hour: public/time.js.
 */
export function Vine({ side, from, to, short }: {
  side: "left" | "right";
  /** "ground": the 3D section above has no free space, so the whole crossing is in this section. "flow": the crossing is mostly above */
  from?: "ground" | "flow";
  /** "flow": the next section has the same colour and no free space at its top. "end": the vine stops here */
  to?: "flow" | "end";
  /** A section with room for only a bit of stem in the margin */
  short?: boolean;
}) {
  return (
    <div className="vine" data-side={side} data-from={from} data-to={to} data-short={short || undefined} aria-hidden="true">
      {from === "ground" ? <i className="vine-dusk" /> : null}
      {to ? null : <i className="vine-fade" />}
      <i className="vine-in" />
      <i className="vine-side" />
      <i className="vine-out" />
    </div>
  );
}

/** The first screen: a vine hangs down each side of the sky. On phones the crossing into the next section starts here too. */
export function HeroVine() {
  return (
    <div className="vine vine-hero" data-side="left" aria-hidden="true">
      <i className="vine-hang" />
      <i className="vine-hang" />
      <i className="vine-fade" />
      <i className="vine-out" />
    </div>
  );
}
