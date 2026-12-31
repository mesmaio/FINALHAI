"use client";

import { useEffect, useRef, useState } from "react";

/** Section links that mark the section on screen. */
export function EventTabs({
  sections,
  label = "Event sections",
}: {
  sections: { id: string; label: string }[];
  label?: string;
}) {
  const [active, setActive] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setActive(entry.target.id);
      },
      // A thin band near the top of the screen, so one section matches at a time.
      { rootMargin: "-25% 0px -74% 0px" }
    );
    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);

  // On phones the tabs scroll sideways, so keep the active one in view.
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (list && tab) list.scrollTo({ left: tab.offsetLeft - list.clientWidth / 3 });
  }, [active]);

  return (
    <nav className="tabs" aria-label={label}>
      <ul ref={listRef}>
        {sections.map(({ id, label: name }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>{name}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
