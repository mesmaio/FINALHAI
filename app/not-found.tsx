import Link from "next/link";
import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell inner>
      <PageTop title={<h1>Page not <em>found.</em></h1>}>
        <div>
          <p>This page does not exist, or it has moved.</p>
          <p className="go"><Link className="btn" href="/">Go to the home page</Link></p>
        </div>
        <p>Looking for an event?<br /><Link href="/events">See all events</Link></p>
      </PageTop>
    </SiteShell>
  );
}
