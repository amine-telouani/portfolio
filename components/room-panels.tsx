"use client";

import {
  about,
  background,
  backgroundIntro,
  contact,
  experience,
  github,
  hero,
  projects,
  skills
} from "../content/portfolio-data";
import { PlayButton } from "./game/game-host";
import type { PanelId } from "./scene/sections";

/* Section panels for the 3D room. Text comes from the shared content file, same as the 2D page. */

const h2 = "text-[26px] leading-[1.15] [font-variation-settings:'wdth'_112]";
const h3 = "text-[18px] leading-snug";
const muted = "text-[var(--muted)]";

export const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[13px] font-medium text-[var(--accent)]">{children}</p>;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="m-0 mt-3 list-none space-y-2 p-0">
      {items.map((item) => (
        <li key={item} className={`flex gap-3 text-[15px] leading-6 ${muted}`}>
          <span aria-hidden="true" className="mt-3 h-px w-3 shrink-0 bg-[var(--line-strong)]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {tags.map((t) => (
        <li key={t} className={`rounded-md border border-[var(--line)] px-2 py-0.5 text-[12px] ${muted}`}>
          {t}
        </li>
      ))}
    </ul>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-link font-medium">
      {children}
    </a>
  );
}

function Intro() {
  return (
    <>
      <Kicker>{hero.kicker}</Kicker>
      <h2 id="panel-title" tabIndex={-1} className={h2}>{hero.title}</h2>
      <p className={`mt-4 text-[17px] leading-7 ${muted}`}>{hero.intro}</p>
    </>
  );
}

function About() {
  return (
    <>
      <h2 id="panel-title" tabIndex={-1} className={h2}>{about.heading}</h2>
      <p className="mt-5 text-[17px] leading-7">{about.lead}</p>
      <p className={`mt-4 ${muted}`}>{about.body}</p>
      <dl className="m-0 mt-7 grid gap-4 border-t border-[var(--line)] pt-5">
        {hero.facts.map(([label, value]) => (
          <div key={label}>
            <dt className={`text-[13px] ${muted}`}>{label}</dt>
            <dd className="tabular m-0 mt-0.5 text-[15px] font-medium">{value}</dd>
          </div>
        ))}
        <div>
          <dt className={`text-[13px] ${muted}`}>Based in</dt>
          <dd className="m-0 mt-0.5 text-[15px] font-medium">{about.basedIn}</dd>
        </div>
      </dl>
    </>
  );
}

function Projects() {
  return (
    <>
      <h2 id="panel-title" tabIndex={-1} className={h2}>Selected projects</h2>
      <p className={`mt-3 ${muted}`}>Research, product work, and low-level experiments with a clear technical center.</p>
      <div className="mt-6 space-y-4">
        {projects.map((p) => (
          <article key={p.title} id={`project-${slug(p.title)}`} className="room-project rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className={`text-[13px] ${muted}`}>{p.meta}</p>
            <h3 className={`mt-1.5 ${h3}`}>{p.title}</h3>
            <p className="mt-2 text-[15px] leading-6">{p.description}</p>
            {p.metric ? (
              <div className="mt-4">
                <p className="tabular flex items-baseline gap-2.5 text-[22px] font-semibold [font-family:var(--font-display)]">
                  <span className={muted}>{p.metric.before}</span>
                  <span aria-hidden="true" className={`text-[16px] ${muted}`}>→</span>
                  <span className="sr-only">to</span>
                  <span className="text-[var(--accent)]">{p.metric.after}</span>
                </p>
                <p className={`text-[13px] ${muted}`}>{p.metric.label}</p>
              </div>
            ) : null}
            <Bullets items={p.details} />
            <div className="mt-4">
              <Tags tags={p.tags} />
            </div>
            {p.play ? (
              <div className="mt-4">
                <PlayButton />
              </div>
            ) : null}
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-[var(--line)] pt-3 text-[15px]">
              {p.links.map((l) => (
                <ExternalLink key={l.label} href={l.href}>
                  {l.label}
                </ExternalLink>
              ))}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}

function Experience() {
  return (
    <>
      <h2 id="panel-title" tabIndex={-1} className={h2}>Experience and training</h2>
      <ol className="m-0 mt-6 list-none border-l border-[var(--line)] p-0">
        {experience.map((item, i) => (
          <li key={item.title} className={`relative pl-6 ${i > 0 ? "pt-7" : ""}`}>
            <span
              aria-hidden="true"
              className={`absolute -left-[5px] h-[9px] w-[9px] rounded-full border-2 border-[var(--background)] ${i > 0 ? "top-[34px]" : "top-1.5"} ${i === 0 ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"}`}
            />
            <p className={`tabular text-[13px] ${muted}`}>{item.date}</p>
            <h3 className={`mt-1 ${h3}`}>{item.title}</h3>
            <p className={`mt-1.5 text-[15px] leading-6 ${muted}`}>{item.detail}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

function Background() {
  return (
    <>
      <Kicker>{backgroundIntro.kicker}</Kicker>
      <h2 id="panel-title" tabIndex={-1} className={h2}>{backgroundIntro.heading}</h2>
      <p className={`mt-3 ${muted}`}>{backgroundIntro.body}</p>
      <div className="mt-6 space-y-6">
        {background.map((item) => (
          <article key={item.title} className="border-t border-[var(--line)] pt-4">
            <p className={`tabular text-[13px] ${muted}`}>{item.date}</p>
            <h3 className={`mt-1 ${h3}`}>{item.title}</h3>
            <p className={`mt-0.5 text-[13px] leading-5 ${muted}`}>{item.organization}</p>
            <p className="mt-3 text-[15px] leading-6">{item.detail}</p>
            <Bullets items={item.points} />
          </article>
        ))}
      </div>
    </>
  );
}

function Skills() {
  return (
    <>
      <h2 id="panel-title" tabIndex={-1} className={h2}>Skills I use to make things work.</h2>
      <div className="mt-6 space-y-6">
        {skills.map(([title, items]) => (
          <div key={title}>
            <h3 className="text-[15px]">{title}</h3>
            <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
              {items.map((item) => (
                <li key={item} className="rounded-md bg-[var(--surface)] px-2.5 py-1 text-[13px] ring-1 ring-[var(--line)]">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

function GitHub() {
  return (
    <>
      <Kicker>{github.kicker}</Kicker>
      <h2 id="panel-title" tabIndex={-1} className={h2}>{github.heading}</h2>
      <p className={`mt-3 ${muted}`}>{github.body}</p>
      <a
        href={github.href}
        target="_blank"
        rel="noreferrer"
        className="mt-6 inline-flex h-11 items-center rounded-lg border border-[var(--line-strong)] px-5 text-[15px] font-medium transition-colors hover:border-[var(--foreground)]"
      >
        {github.cta}
      </a>
    </>
  );
}

function Contact() {
  return (
    <>
      <h2 id="panel-title" tabIndex={-1} className={h2}>{contact.heading}</h2>
      <p className={`mt-3 ${muted}`}>{contact.body}</p>
      <a
        href={`mailto:${contact.email}`}
        className="mt-6 inline-flex h-11 items-center rounded-lg bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-ink)] transition-[filter] hover:brightness-110"
      >
        {contact.email}
      </a>
      <p className="mt-5 flex gap-6 text-[15px]">
        {contact.links.map((l) => (
          <ExternalLink key={l.label} href={l.href}>
            {l.label}
          </ExternalLink>
        ))}
      </p>
    </>
  );
}

export function PanelContent({ id }: { id: PanelId }) {
  switch (id) {
    case "intro":
      return <Intro />;
    case "about":
      return <About />;
    case "projects":
      return <Projects />;
    case "experience":
      return <Experience />;
    case "background":
      return <Background />;
    case "skills":
      return <Skills />;
    case "github":
      return <GitHub />;
    case "contact":
      return <Contact />;
  }
}
