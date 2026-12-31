import { EventFeature } from "@/components/EventFeature";
import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";
import { getEvents } from "@/lib/events";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/events",
  "Events",
  "Every TAKSH ’27 event at Newton School of Technology, Pune. See prizes, schedules and rules, then register on Unstop."
);

export default async function EventsPage() {
  const events = await getEvents();

  return (
    <SiteShell inner>
      <PageTop title={<h1>Pick your <em>challenge.</em></h1>} onInk>
        <p>Open an event for its schedule, prizes and rules. Registration is on Unstop.</p>
        <p><b>Friday, 29 January 2027</b><br />Finals at NST Pune</p>
      </PageTop>
      <section className="section ink">
        <div className="wrap">
          {events.length > 0
            ? events.map((event) => <EventFeature key={event.id} event={event} />)
            : <p className="tag">Events will be announced soon.</p>}
        </div>
      </section>
    </SiteShell>
  );
}
