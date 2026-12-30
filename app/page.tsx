import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AddToCalendar } from "@/components/AddToCalendar";
import { EventFeature } from "@/components/EventFeature";
import { HeroEffects } from "@/components/HeroEffects";
import { LogoBelt } from "@/components/LogoBelt";
import { PastSpeakers } from "@/components/PastSpeakers";
import { SiteShell } from "@/components/SiteShell";
import { Sky } from "@/components/Sky";
import { getEvents } from "@/lib/events";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const events = await getEvents();
  const open = events.some((event) => event.unstop_url);
  const note = open ? "Registrations are open." : "Registrations open soon.";

  return (
    <SiteShell>
      <section className="hero day" id="top">
        <div className="wrap hero-stack">
          <Image className="mark" preload src="/assets/logos/taksh.svg" alt="TAKSH ’27" width={640} height={112} />
          <p className="lead">Newton School of Technology’s flagship E-Summit, <span className="nb">by Shark Sphere</span></p>
          <div className="dither">
            <div className="words"><h1>Apogee of <em>Ambition</em></h1></div>
            <canvas aria-hidden="true"></canvas>
          </div>
          <div className="facts">
            <div>
              <p><b>Friday, 29 January 2027</b><br />Newton School of Technology, Pune</p>
              <p className="go"><Link className="btn" href="/register">Register for events</Link><span>{note}</span></p>
            </div>
            <div className="count">
              <div className="timer" role="timer" aria-label="Time left until 29 January 2027" hidden>
                <span><b>00</b> days</span><span><b>00</b> hours</span><span><b>00</b> minutes</span><span><b>00</b> seconds</span>
              </div>
            </div>
          </div>
          <Sky label="Ancient Takshashila in the light of this hour: stone halls and courtyards stepping up to a great domed stupa, among trees" />
          <div className="film">
            <video poster="/assets/video/film.webp" muted loop playsInline disablePictureInPicture preload="none" aria-hidden="true" tabIndex={-1}></video>
            <div className="film-row" hidden>
              <button className="chip" type="button" data-watch>Watch with sound</button>
              <button className="chip" type="button" data-pause>Pause</button>
            </div>
          </div>
        </div>
      </section>

      <section className="section paper" id="manifesto">
        <div className="wrap">
          <h2>India needs <em>founders.</em></h2>
          <p className="statement">TAKSH brings <b>student innovators</b>, <b>startup founders</b> and <b>industry leaders</b> together for <mark>one day</mark> of making, challenging and connecting.</p>
          <ul className="asks">
            <li><h3>Vision</h3><p>What can we imagine?</p></li>
            <li><h3>Innovation</h3><p>What can we change?</p></li>
            <li><h3>Enterprise</h3><p>What can we build?</p></li>
            <li><h3>Leadership</h3><p>Who will lead?</p></li>
          </ul>
        </div>
      </section>

      <section className="section paper partners" id="partners">
        <div className="wrap">
          <div className="head">
            <h2>Trusted by</h2>
            <p className="sub">Our previous sponsors and partners.</p>
          </div>
          <LogoBelt />
        </div>
      </section>

      <section className="section paper past" id="past-speakers">
        <div className="wrap">
          <div className="head">
            <h2>Past speakers</h2>
            <p className="sub">Industry leaders who have already taught our builders, at Shark Sphere Masterclasses.</p>
          </div>
          <PastSpeakers />
        </div>
      </section>

      <section className="pass-wrap paper" aria-labelledby="pass-title">
        <div className="wrap">
          <div className="pass">
            <div className="pass-main">
              <h2 id="pass-title">Pick your event. <span>Take your place.</span></h2>
              <p>Pitch your startup in Karobaar, or come to listen, learn and meet the people building. <span>{note}</span></p>
              <Link className="btn btn-light" href="/register">Register for events</Link>
            </div>
            <div className="pass-stub">
              <canvas className="pass-art" aria-hidden="true"></canvas>
              <p><b>29</b> January 2027<br />Friday, Pune</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section ink" id="events">
        <div className="wrap">
          <div className="head">
            <h2>Ideas are meant to be <em>tested.</em></h2>
            <p className="sub">₹90,000 proposed total prize pool. Register on Unstop, finals at NST Pune.</p>
          </div>
          {events.map((event) => (
            <EventFeature key={event.id} event={event} />
          ))}
        </div>
      </section>

      <section className="section ink agenda" id="agenda">
        <div className="wrap">
          <div className="head">
            <h2>Summit agenda</h2>
            <p className="sub">The timed programme for 29 January is coming soon. This is what we are planning.</p>
          </div>
          <div className="cards">
            <article className="card">
              <div className="card-top">
                <Image src="/assets/img/card-boardroom.webp" sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 440px" alt="A team of students talking through a problem at a table" width={720} height={1160} />
                <div className="card-title"><h3>The <em>Boardroom</em> Challenge</h3></div>
              </div>
              <div className="card-body">
                <p>A business case competition. Solve a real company problem, then pitch to its leadership. No coding.</p>
                <ul>
                  <li>Online pre-round on a written case</li>
                  <li>Top 15 teams reach the final</li>
                  <li>Live final on campus</li>
                </ul>
                <p className="meta">Teams of 3, 120-minute final</p>
              </div>
            </article>
            <article className="card">
              <div className="card-top">
                <Image src="/assets/img/card-stage.webp" sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 440px" alt="A founder panel on a lit stage, in front of an audience" width={720} height={1160} />
                <div className="card-title"><h3>The Main <em>Stage</em></h3></div>
              </div>
              <div className="card-body">
                <p>Founders in front of the whole summit, answering the questions that matter most to builders.</p>
                <ul>
                  <li>Celebrity Founder Keynote</li>
                  <li>Founder Rapid Fire and Panel</li>
                </ul>
                <p className="meta">Swimming Pool Ground, 1.5 hours each</p>
              </div>
            </article>
            <article className="card">
              <div className="card-top">
                <Image src="/assets/img/card-connect.webp" sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 440px" alt="Students talking and smiling in a busy room" width={720} height={1160} />
                <div className="card-title"><h3>Learn and <em>Connect</em></h3></div>
              </div>
              <div className="card-body">
                <p>Smaller rooms for practical sessions, and a floor where Pune’s startups meet mentors and investors.</p>
                <ul>
                  <li>Fireside chat: The Founder’s Reality</li>
                  <li>Workshop: Build, Test, Solve</li>
                  <li>Expert session: The Mechanics of Building</li>
                  <li>Startup showcase and networking</li>
                </ul>
                <p className="meta">Talks and workshop, 1.5 hours each</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section ink campus" aria-labelledby="gallery-title">
        <div className="wrap">
          <div className="head">
            <h2 id="gallery-title">Our campus, in action</h2>
            <p className="sub">Photos from Tekron, our campus tech fest.</p>
          </div>
          <div className="gallery">
            <figure><Image src="/assets/img/robot-crowd-1400.webp" sizes="(max-width: 700px) 100vw, 700px" width={1400} height={788} alt="A crowd of students watching two robots compete" /></figure>
            <figure><Image src="/assets/img/drone-hoops-1000.webp" sizes="(max-width: 700px) 50vw, 350px" width={1000} height={562} alt="A drone flying through coloured hoops" /></figure>
            <figure><Image src="/assets/img/rc-cars-1000.webp" sizes="(max-width: 700px) 50vw, 350px" width={1000} height={562} alt="Students racing a remote-control car over a ramp" /></figure>
          </div>
        </div>
      </section>

      <section className="section paper" id="speakers">
        <div className="wrap">
          <div className="head">
            <h2>Who you’ll hear from</h2>
            <p className="sub">The 2027 speakers will be announced here.</p>
          </div>
          <ul className="people">
            {["Founder keynote", "Founder panel", "Fireside chat", "Expert session"].map((slot) => (
              <li key={slot}>
                <div className="portrait"><Image src="/assets/img/speaker-placeholder.svg" alt="" width={720} height={900} /></div>
                <h3>To be announced</h3>
                <p>{slot}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cta sun" id="register">
        <div className="wrap">
          <h2>Shaping <em>Tomorrow.</em></h2>
          <p>Built in India. Friday, 29 January 2027. {open ? "Registrations are open." : "Passes coming soon."}</p>
          {open
            ? <Link className="btn btn-light" href="/register">Register</Link>
            : <AddToCalendar />}
        </div>
        <div className="scene" aria-hidden="true" />
      </section>

      <section className="section paper" id="faq">
        <div className="wrap faq">
          <div>
            <h2>FAQ</h2>
            <p className="sub">Details may still change before the event.</p>
          </div>
          <div>
            <details><summary>Who can attend TAKSH ’27?</summary><p>University students, aspiring founders, early-stage startup teams, mentors and investors from across India.</p></details>
            <details><summary>What is the team size for Karobaar?</summary><p>One to five people, so you can enter alone. Teams can mix colleges. Every member must be a current school, UG or PG student.</p></details>
            <details><summary>Is the competition online or offline?</summary><p>Both. Round 1 is online. Up to 8–10 shortlisted teams then pitch in person at Newton School of Technology, Pune, on 29 January 2027.</p></details>
            <details><summary>Will outstation finalists get accommodation?</summary><p>Finalists will be sent guidance on places to stay near campus once results are out. The details are still to be confirmed.</p></details>
            <details><summary>When do Karobaar entries close?</summary><p>Round 1 closes on 17 January 2027 at 11:59 PM IST.</p></details>
          </div>
        </div>
      </section>

      <dialog className="player" aria-label="The TAKSH film">
        <div className="player-top"><p>TAKSH ’27, the film</p><button className="chip" type="button" data-close>Close</button></div>
        <video controls playsInline preload="none" poster="/assets/video/film.webp"></video>
      </dialog>
      <HeroEffects />
    </SiteShell>
  );
}
