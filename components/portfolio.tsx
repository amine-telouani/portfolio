import Image from "next/image";
import Spectrum from "./spectrum";
import ThemeToggle from "./theme-toggle";
import ViewSwitch from "./view-switch";
import { PlayButton } from "./game/game-host";
import { about, background, backgroundIntro, contact, experience, github, hero, projects, skills, type Project } from "../content/portfolio-data";


const wrap = "mx-auto w-full max-w-[1160px] px-5 sm:px-8";
const h2 = "text-[28px] leading-[1.15] sm:text-[34px]";
const sectionPad = "py-20 sm:py-24";
const buttonBase =
  "inline-flex h-11 items-center justify-center rounded-lg px-5 text-[15px] font-medium transition-[background-color,border-color,filter,transform] duration-200 active:translate-y-px";
const primaryButton = `${buttonBase} bg-[var(--accent)] text-[var(--accent-ink)] hover:brightness-110`;
const secondaryButton = `${buttonBase} border border-[var(--line-strong)] text-[var(--foreground)] hover:border-[var(--foreground)]`;

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[13px] font-medium text-[var(--accent)]">{children}</p>;
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
      {tags.map((tag) => (
        <li key={tag} className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[12px] text-[var(--muted)]">
          {tag}
        </li>
      ))}
    </ul>
  );
}

function Details({ items }: { items: string[] }) {
  return (
    <ul className="m-0 list-none space-y-2.5 p-0">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-6 text-[var(--muted)]">
          <span aria-hidden="true" className="mt-3 h-px w-3 shrink-0 bg-[var(--line-strong)]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ProjectLinks({ links }: { links: Project["links"] }) {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--line)] pt-4 text-[15px] font-medium">
      {links.map((link) => (
        <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="text-link">
          {link.label}
        </a>
      ))}
    </p>
  );
}

export default function Portfolio() {
  const [featured, ...rest] = projects;

  return (
    <main>
      <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--background)_85%,transparent)] backdrop-blur-md">
        <div className={`${wrap} flex h-16 items-center justify-between`}>
          <a
            href="#top"
            className="text-[17px] font-semibold tracking-[0.02em] [font-family:var(--font-display)] [font-variation-settings:'wdth'_125]"
          >
            AT<span className="text-[var(--accent)]">.</span>
          </a>
          <div className="flex items-center gap-7">
            <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
              {[
                ["About", "#about"],
                ["Projects", "#projects"],
                ["Experience", "#experience"],
                ["Contact", "#contact"]
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="text-[14px] text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
                >
                  {label}
                </a>
              ))}
            </nav>
            <ViewSwitch />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section id="top" className={`${wrap} pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pt-24`}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end lg:gap-16">
          <div>
            <p className="rise flex items-center gap-2.5 text-[14px] text-[var(--muted)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              {hero.kicker}
            </p>
            <h1
              className="rise mt-5 max-w-[760px] text-[36px] leading-[1.1] sm:text-[46px] lg:text-[56px] lg:leading-[1.06]"
              style={{ "--delay": "80ms" } as React.CSSProperties}
            >
              {hero.title}
            </h1>
            <p
              className="rise mt-6 max-w-[34rem] text-[17px] leading-7 text-[var(--muted)]"
              style={{ "--delay": "160ms" } as React.CSSProperties}
            >
              {hero.intro}
            </p>
            <div className="rise mt-9 flex flex-wrap gap-3" style={{ "--delay": "240ms" } as React.CSSProperties}>
              <a href="#projects" className={primaryButton}>
                View projects
              </a>
              <a href="#contact" className={secondaryButton}>
                Contact
              </a>
            </div>
          </div>
          <div
            className="rise relative aspect-[4/5] w-full max-w-[240px] overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface)] lg:max-w-none"
            style={{ "--delay": "200ms" } as React.CSSProperties}
          >
            <Image
              src="/DSC_0558.JPG"
              alt="Portrait of Amine Telouani"
              fill
              priority
              sizes="(max-width: 1023px) 240px, 280px"
              className="object-cover object-top [filter:brightness(0.86)_saturate(0.85)_contrast(1.04)]"
            />
          </div>
        </div>

        <dl
          className="rise m-0 mt-16 grid border-t border-[var(--line)] sm:grid-cols-3"
          style={{ "--delay": "320ms" } as React.CSSProperties}
        >
          {hero.facts.map(([label, value], index) => (
            <div
              key={label}
              className={`py-5 ${index > 0 ? "border-t border-[var(--line)] sm:border-l sm:border-t-0 sm:pl-6" : ""} ${index < 2 ? "sm:pr-6" : ""}`}
            >
              <dt className="text-[13px] text-[var(--muted)]">{label}</dt>
              <dd className="tabular m-0 mt-1 text-[15px] font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="about" className="border-t border-[var(--line)]">
        <div className={`${wrap} ${sectionPad} grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16`}>
          <h2 className={`${h2} max-w-md`}>{about.heading}</h2>
          <div className="max-w-[38rem]">
            <p className="text-[18px] leading-8">
              {about.lead}
            </p>
            <p className="mt-5 text-[var(--muted)]">
              {about.body}
            </p>
            <dl className="m-0 mt-8 border-t border-[var(--line)] pt-5">
              <dt className="text-[13px] text-[var(--muted)]">Based in</dt>
              <dd className="m-0 mt-1 text-[15px] font-medium">{about.basedIn}</dd>
            </dl>
          </div>
        </div>
      </section>

      <section id="projects" className="border-t border-[var(--line)]">
        <div className={`${wrap} ${sectionPad}`}>
          <h2 className={h2}>Selected projects</h2>
          <p className="mt-4 max-w-[34rem] text-[var(--muted)]">
            Research, product work, and low-level experiments with a clear technical center.
          </p>

          <article className="card mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
            <div className="flex flex-col">
              <p className="text-[13px] text-[var(--muted)]">{featured.meta}</p>
              <h3 className="mt-2 text-[22px] leading-tight sm:text-[26px]">{featured.title}</h3>
              <p className="mt-4 text-[16px] leading-7">{featured.description}</p>
              {featured.metric ? (
                <div className="mt-6">
                  <p className="tabular flex items-baseline gap-3 text-[26px] font-semibold [font-family:var(--font-display)]">
                    <span className="text-[var(--muted)]">{featured.metric.before}</span>
                    <span aria-hidden="true" className="text-[18px] text-[var(--muted)]">→</span>
                    <span className="sr-only">to</span>
                    <span className="text-[var(--accent)]">{featured.metric.after}</span>
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--muted)]">{featured.metric.label}</p>
                </div>
              ) : null}
              <div className="mt-6">
                <Details items={featured.details} />
              </div>
              <div className="mt-auto space-y-5 pt-8">
                <Tags tags={featured.tags} />
                <ProjectLinks links={featured.links} />
              </div>
            </div>
            <div className="min-w-0 rounded-[10px] border border-[var(--line)] bg-[var(--background)] p-4 sm:p-5 lg:self-start">
              <Spectrum />
            </div>
          </article>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {rest.map((project) => (
              <article key={project.title} className="card flex flex-col p-6">
                <p className="text-[13px] text-[var(--muted)]">{project.meta}</p>
                <h3 className="mt-2 text-[20px] leading-snug">{project.title}</h3>
                <p className="mt-3 text-[15px] leading-6">{project.description}</p>
                <div className="mt-5">
                  <Details items={project.details} />
                </div>
                <div className="mt-auto space-y-5 pt-7">
                  <Tags tags={project.tags} />
                  {project.play ? <PlayButton /> : null}
                  <ProjectLinks links={project.links} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="border-t border-[var(--line)]">
        <div className={`${wrap} ${sectionPad} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16`}>
          <h2 className={`${h2} max-w-md`}>Experience and training</h2>
          <ol className="m-0 list-none border-l border-[var(--line)] p-0">
            {experience.map((item, index) => (
              <li key={item.title} className={`relative pl-7 ${index > 0 ? "pt-9" : ""}`}>
                <span
                  aria-hidden="true"
                  className={`absolute -left-[5px] h-[9px] w-[9px] rounded-full border-2 border-[var(--background)] ${index > 0 ? "top-[42px]" : "top-1.5"} ${index === 0 ? "bg-[var(--accent)]" : "bg-[var(--line-strong)]"}`}
                />
                <p className="tabular text-[13px] text-[var(--muted)]">{item.date}</p>
                <h3 className="mt-1 text-[18px]">{item.title}</h3>
                <p className="mt-2 max-w-[36rem] text-[15px] leading-6 text-[var(--muted)]">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="technical-background" className="border-t border-[var(--line)]">
        <div className={`${wrap} ${sectionPad}`}>
          <Kicker>{backgroundIntro.kicker}</Kicker>
          <h2 className={`${h2} max-w-2xl`}>{backgroundIntro.heading}</h2>
          <p className="mt-4 max-w-[36rem] text-[var(--muted)]">
            {backgroundIntro.body}
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {background.map((item) => (
              <article key={item.title} className="border-t border-[var(--line)] pt-5">
                <p className="tabular text-[13px] text-[var(--muted)]">{item.date}</p>
                <h3 className="mt-2 text-[18px] leading-snug">{item.title}</h3>
                <p className="mt-1 text-[13px] leading-5 text-[var(--muted)]">{item.organization}</p>
                <p className="mt-4 text-[15px] leading-6">{item.detail}</p>
                <div className="mt-4">
                  <Details items={item.points} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="skills" className="border-t border-[var(--line)]">
        <div className={`${wrap} ${sectionPad}`}>
          <h2 className={h2}>Skills I use to make things work.</h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {skills.map(([title, items]) => (
              <div key={title}>
                <h3 className="text-[15px]">{title}</h3>
                <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
                  {items.map((item) => (
                    <li
                      key={item}
                      className="rounded-md bg-[var(--surface)] px-2.5 py-1 text-[13px] text-[var(--foreground)] ring-1 ring-[var(--line)]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="github" className={wrap}>
        <div className="flex flex-col gap-8 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Kicker>{github.kicker}</Kicker>
            <h2 className="max-w-xl text-[22px] leading-snug sm:text-[26px]">
              {github.heading}
            </h2>
            <p className="mt-3 max-w-[34rem] text-[15px] leading-6 text-[var(--muted)]">
              {github.body}
            </p>
          </div>
          <a href={github.href} target="_blank" rel="noreferrer" className={`${secondaryButton} shrink-0`}>
            {github.cta}
          </a>
        </div>
      </section>

      <section id="contact">
        <div className={`${wrap} ${sectionPad} grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end`}>
          <div>
            <h2 className="text-[32px] leading-[1.1] sm:text-[44px]">{contact.heading}</h2>
            <p className="mt-5 max-w-[30rem] text-[17px] leading-7 text-[var(--muted)]">
              {contact.body}
            </p>
          </div>
          <div className="flex flex-col gap-5 lg:items-end">
            <a href={`mailto:${contact.email}`} className={`${primaryButton} w-full sm:w-auto`}>
              {contact.email}
            </a>
            <p className="flex gap-6 text-[15px] font-medium">
              <a href="https://github.com/amine-telouani" target="_blank" rel="noreferrer" className="text-link">
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/amine-telouani-b735592a1/"
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                LinkedIn
              </a>
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--line)]">
        <div className={`${wrap} flex flex-col gap-1 py-6 text-[13px] text-[var(--muted)] sm:flex-row sm:justify-between`}>
          <span>Amine Telouani</span>
          <span>Casablanca, Morocco</span>
        </div>
      </footer>
    </main>
  );
}
