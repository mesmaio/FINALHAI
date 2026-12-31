import type { Metadata } from "next";
import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";
import { TeamSection } from "@/components/TeamSection";

export const metadata: Metadata = {
  title: "Team",
  description:
    "Built by believers. Driven by builders. Meet the 23-member team shaping TAKSH ’27 at Newton School of Technology, Pune.",
  alternates: { canonical: "/team" },
};

export default function TeamPage() {
  return (
    <SiteShell inner>
      <PageTop
        title={
          <h1>
            Team behind <em>TAKSH.</em>
          </h1>
        }
      >
        <p>23 builders across 6 guilds at Newton School of Technology, Pune.</p>
        <p>
          <b>Organising Team</b>
          <br />
          TAKSH ’27 · Shark Sphere
        </p>
      </PageTop>
      <TeamSection />
    </SiteShell>
  );
}
