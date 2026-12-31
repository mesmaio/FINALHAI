"use client";

import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <SiteShell inner>
      <PageTop title={<h1>Something <em>broke.</em></h1>}>
        <div>
          <p>This page did not load. Please try again.</p>
          <p className="go"><button type="button" className="btn" onClick={() => retry()}>Try again</button></p>
        </div>
        <p>Still not working?<br /><a href="mailto:taksh@shark-sphere.com">taksh@shark-sphere.com</a></p>
      </PageTop>
    </SiteShell>
  );
}
