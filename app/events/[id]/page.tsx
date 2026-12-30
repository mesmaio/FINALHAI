import type { Metadata } from "next";
import { getImageProps } from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { EventFacts } from "@/components/EventFeature";
import { EventName } from "@/components/EventName";
import { EventPoster } from "@/components/EventPoster";
import { EventTabs } from "@/components/EventTabs";
import { EventTicket } from "@/components/EventTicket";
import { PageTop } from "@/components/PageTop";
import { RegisterLink } from "@/components/RegisterLink";
import { SiteShell } from "@/components/SiteShell";
import { contactHref, dateBadge } from "@/lib/event-form";
import { getEvents, type EventItem } from "@/lib/events";
import { pageMetadata } from "@/lib/metadata";

// Without this, the first visit after an admin change can show the event as it was at build time.
export const ensureStatic = "navigation";
// A first visit to a new event waits for the page, so an event that does not exist still answers 404.
export const instant = false;

type Props = { params: Promise<{ id: string }> };

const SECTIONS = [
  { id: "timeline", label: "Stages and timeline" },
  { id: "about", label: "About" },
  { id: "rules", label: "Rules" },
  { id: "prizes", label: "Prizes" },
  { id: "announcements", label: "Announcements" },
  { id: "contact", label: "Contact" },
  { id: "qa", label: "Q&A" },
];

export async function generateStaticParams() {
  const events = await getEvents();
  // Next.js needs at least one path at build time. The placeholder renders the 404 page.
  if (events.length === 0) return [{ id: "__none__" }];
  return events.map((event) => ({ id: event.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const event = (await getEvents()).find((e) => e.slug === id);
  if (!event) return { title: "Event not found" };
  // Resized by Next.js: a poster can be 4 MB or WebP, which some link previews do not show.
  const image = event.poster_url
    ? {
        url: getImageProps({ src: event.poster_url, alt: "", width: 600, height: 600 }).props.src,
        alt: `${event.name} poster`,
      }
    : undefined;
  return pageMetadata(`/events/${event.slug}`, event.name, event.summary, image);
}

/** "Finale attendance: all members…" gets a bold start. */
function Point({ text }: { text: string }) {
  const [, label, rest] = text.match(/^([^:]{2,60}): (.+)$/) ?? [];
  return <li>{label ? <><b>{label}:</b> {rest}</> : text}</li>;
}

/** Blank lines separate blocks. Lines that start with "•" become a list, and the line above them its heading. */
function AboutText({ text }: { text: string }) {
  return text.split(/\n\s*\n/).map((block, idx) => {
    const lines = block.split("\n").filter((line) => line.trim());
    const bullets = lines.filter((line) => line.trim().startsWith("•"));
    const plain = lines.filter((line) => !line.trim().startsWith("•"));
    return (
      <div key={idx}>
        {plain.map((line, i) => (bullets.length > 0 ? <h3 key={i}>{line}</h3> : <p key={i}>{line}</p>))}
        {bullets.length > 0 && (
          <ul className="points">
            {bullets.map((line, i) => <Point key={i} text={line.trim().slice(1).trim()} />)}
          </ul>
        )}
      </div>
    );
  });
}

function Pairs({ items }: { items: EventItem[] }) {
  return (
    <ul className="pairs">
      {items.map((item, idx) => <li key={idx}><h3>{item.title}</h3><p>{item.detail}</p></li>)}
    </ul>
  );
}

export default async function EventDetailPage({ params }: Props) {
  const { id } = await params;
  const events = await getEvents();
  const event = events.find((e) => e.slug === id);
  if (!event) notFound();

  const others = events.filter((e) => e.id !== event.id);
  // Next.js can keep two event pages in the document, so each id has the event in it.
  const sections = SECTIONS.map((s) => ({ ...s, id: `${event.slug}-${s.id}` }));
  const row = (key: string, title: string, children: ReactNode, aside?: ReactNode) => (
    <section className="part" id={`${event.slug}-${key}`}>
      <div className="part-head">
        <h2>{title}</h2>
        {aside}
      </div>
      <div>{children}</div>
    </section>
  );

  return (
    <SiteShell inner>
      <PageTop background={event.background_url} title={<h1 className="event-name"><EventName name={event.name} /></h1>}>
        <div>
          {event.tagline && <p className="tag">{event.tagline}</p>}
          <div className="go"><RegisterLink event={event} /></div>
        </div>
        <EventFacts event={event} />
      </PageTop>

      <section className="section paper event-body">
        <EventTabs sections={sections} />
        <div className="wrap">
          <section className="when" id={`${event.slug}-timeline`}>
            <h2>Stages and <em>timeline</em></h2>
            {event.schedule.length > 0 ? (
              <ol className="stages">
                {event.schedule.map((item, idx) => {
                  const date = dateBadge(item.detail);
                  return (
                    <li key={idx}>
                      <span className="stage-date" aria-hidden="true">
                        {date ? <><b>{date.day}</b> <em>{date.month}</em></> : <b>{idx + 1}</b>}
                      </span>
                      <h3>{item.title}</h3>
                      <p>{item.detail}</p>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="sub">The schedule will be announced soon.</p>}
          </section>

          {row("about", "About the event", <AboutText text={event.about || event.summary} />, (
            <div className="poster"><EventPoster event={event} sizes="(max-width: 1000px) 100vw, 480px" /></div>
          ))}

          {row("rules", "Rules and eligibility", event.rules.length > 0
            ? <ul className="points">{event.rules.map((rule, idx) => <Point key={idx} text={rule} />)}</ul>
            : <p>The rules will be announced soon.</p>)}

          {row("prizes", "Rewards and prizes", (
            <>
              <p className="tag">{event.prize || "To be announced"}</p>
              {event.prizes.length > 0 && <Pairs items={event.prizes} />}
            </>
          ))}

          {row("announcements", "Announcements", event.announcements.length > 0
            ? <Pairs items={event.announcements} />
            : <p>There are no announcements yet.</p>)}

          {row("contact", "Contact the organisers", event.contacts.length > 0 ? (
            <ul className="pairs">
              {event.contacts.map((item, idx) => {
                const href = contactHref(item.detail);
                return (
                  <li key={idx}>
                    <h3>{item.title}</h3>
                    <p>{href ? <a href={href}>{item.detail}</a> : item.detail}</p>
                  </li>
                );
              })}
            </ul>
          ) : <p>Contact details will be added soon.</p>)}

          {row("qa", "Questions and answers", event.faqs.length > 0 ? (
            <div className="qa">
              {event.faqs.map((item, idx) => (
                <details key={idx}><summary>{item.title}</summary><p>{item.detail}</p></details>
              ))}
            </div>
          ) : <p>Questions and answers will be added soon.</p>)}

          <EventTicket event={event} link={{ label: "All events", href: "/events" }} />
        </div>
      </section>

      {others.length > 0 && (
        <section className="section ink" aria-labelledby={`${event.slug}-others`}>
          <div className="wrap">
            <h2 id={`${event.slug}-others`}>Other events</h2>
            <ul className="roll">
              {others.map((other) => (
                <li key={other.id}>
                  <Link href={`/events/${other.slug}`}>
                    <h3>{other.name}</h3>
                    <span>{other.category}</span>
                    <b>{other.prize}</b>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Phones and tablets: registration stays in reach. */}
      {event.unstop_url && <div className="event-bar"><RegisterLink event={event} /></div>}
    </SiteShell>
  );
}
