import type { CSSProperties } from "react";

/** "Karobaar: The CEO Challenge" becomes a large "Karobaar" with the rest under it. A long word makes it smaller, so it does not break:
 * `--fit` is for the serif in the admin panel, `--fit-wide` for the wider letters of the website. */
export function EventName({ name }: { name: string }) {
  const [first, ...rest] = name.split(": ");
  const longest = Math.max(...first.split(" ").map((word) => word.length));
  return (
    <>
      <em style={{ "--fit": Math.min(1, 9 / longest), "--fit-wide": Math.min(1, 8 / longest) } as CSSProperties}>{first}</em> {rest.join(": ")}
    </>
  );
}
