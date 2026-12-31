import Image from "next/image";
import { TicketDots } from "@/components/DotTitle";
import { LogoBelt } from "@/components/LogoBelt";
import { PageTop } from "@/components/PageTop";
import { SiteShell } from "@/components/SiteShell";
import { pageMetadata } from "@/lib/metadata";
import { SPONSORS } from "@/lib/taksh-data";

export const metadata = pageMetadata(
  "/sponsors",
  "Sponsors",
  "Call for sponsorships: partner with TAKSH ’27, the official Entrepreneurship Summit of Newton School of Technology, Pune."
);

const CONTACTS = [
  { role: "Partnerships Head", name: "Rameez Rahman", phone: "+91 93018 04524" },
  { role: "Events Head", name: "Yasir Eqbal", phone: "+91 82352 23676" },
];

const CHANNELS = [
  {
    label: "Email",
    value: "taksh@shark-sphere.com",
    href: `mailto:taksh@shark-sphere.com?subject=${encodeURIComponent("TAKSH 2027 sponsorship")}`,
  },
  { label: "Instagram", value: "@taksh.esummit", href: "https://www.instagram.com/taksh.esummit/" },
  { label: "Website", value: "taksh.shark-sphere.com", href: "https://taksh.shark-sphere.com" },
];

export default function SponsorsPage() {
  return (
    <SiteShell inner>
      <PageTop title={<h1>Call for <em>sponsorships.</em></h1>}>
        <p>Partner with the official Entrepreneurship Summit of Newton School of Technology, Pune.</p>
        <p>Ask our team for partnership decks, custom deliverables and sponsorship opportunities.</p>
      </PageTop>

      {SPONSORS.length > 0 && (
        <section className="section paper" aria-labelledby="sponsors-title">
          <div className="wrap">
            <h2 id="sponsors-title">Our sponsors</h2>
            <ul className="backers">
              {SPONSORS.map(({ name, tier, logo, url }) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener">
                    <span className="backer-logo"><Image src={logo} alt="" fill sizes="(max-width: 1000px) 50vw, 320px" /></span>
                    <h3>{name}</h3>
                    <span>{tier}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="section paper" aria-labelledby="partners-title">
        <div className="wrap">
          <div className="head">
            <h2 id="partners-title">Trusted by</h2>
            <p className="sub">Our previous sponsors and partners.</p>
          </div>
          <LogoBelt />
        </div>
      </section>

      <section className="section ink" aria-labelledby="contacts-title">
        <div className="wrap">
          <div className="head">
            <h2 id="contacts-title">Talk to <em>us.</em></h2>
            <p className="sub">Direct sponsorship contacts and our official channels.</p>
          </div>
          <ul className="pass halves">
            {CONTACTS.map(({ role, name, phone }, idx) => {
              const digits = phone.replace(/\D/g, "");
              return (
                <li key={name} className={idx === 0 ? "pass-main" : "pass-stub"}>
                  {idx > 0 && <TicketDots />}
                  <div>
                    <p>{role}</p>
                    <h3>{name}</h3>
                    <p>{phone}</p>
                    <div className="go">
                      <a className="btn btn-light" href={`tel:+${digits}`} aria-label={`Call ${name}`}>Call</a>
                      <a className="btn btn-line" href={`https://wa.me/${digits}`} target="_blank" rel="noopener" aria-label={`WhatsApp ${name} (opens in a new tab)`}>WhatsApp</a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <ul className="roll channels">
            {CHANNELS.map(({ label, value, href }) => (
              <li key={label}>
                <a href={href} {...(href.startsWith("https:") && { target: "_blank", rel: "noopener" })}>
                  <span>{label}</span>
                  <b>{value}</b>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </SiteShell>
  );
}
