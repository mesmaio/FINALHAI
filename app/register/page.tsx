import { AddToCalendar } from "@/components/AddToCalendar";
import { EventTicket } from "@/components/EventTicket";
import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";
import { getEvents } from "@/lib/events";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/register",
  "Register",
  "Register for the TAKSH ’27 events on Unstop. Friday, 29 January 2027, Newton School of Technology, Pune."
);

export default async function RegisterPage() {
  const events = await getEvents();

  return (
    <SiteShell inner>
      <PageTop title={<h1>Take your <em>place.</em></h1>}>
        <p>Pick your event, then complete the registration on Unstop. Each event has its own form.</p>
        <p>Questions?<br /><a href="mailto:taksh@shark-sphere.com">taksh@shark-sphere.com</a></p>
      </PageTop>
      <section className="section paper">
        <div className="wrap tickets">
          {events.map((event) => (
            <EventTicket key={event.id} event={event} link={{ label: "View details", href: `/events/${event.slug}` }} />
          ))}
          {events.length === 0 && <p className="tag">Events will be announced soon.</p>}
          <div className="go">
            <AddToCalendar />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
