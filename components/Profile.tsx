import { ABOUT, PROFILE, PROJECTS, SKILL_GROUPS } from "@/lib/content";

// The whole portfolio as plain, server-rendered HTML. Search engines, link previews and screen readers read this
// (the 3D room is a canvas they can't), and on a device that can't show 3D it's what the visitor sees: the page
// reveals it then (html.no-webgl, set by Experience). It comes from lib/content.ts, like everything in the room.

const role = `${PROFILE.role[0].toUpperCase()}${PROFILE.role.slice(1)} developer`;
const heading = "text-xs tracking-[0.35em] text-amber-200/70 uppercase";
const link = "rounded-full border border-white/20 px-4 py-2 text-sm text-white transition hover:bg-white/10";

export default function Profile() {
  return (
    <article className="profile sr-only font-sans text-white/80">
      <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <header>
        <p className={heading}>{PROFILE.location}</p>
        <h1 className="mt-4 text-4xl font-light tracking-wide text-white sm:text-6xl">{PROFILE.name}</h1>
        <p className="mt-3 text-lg text-white/60">
          {role} at {PROFILE.company}
        </p>
        <p className="mt-8 text-xl leading-relaxed text-white/85">{PROFILE.oneLiner}</p>
        <p className="profile-note mt-8 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/55">
          This portfolio is a 3D room you walk into. Your browser can&apos;t show 3D, so here is everything in it.
        </p>
      </header>

      <section className="mt-16">
        <h2 className={heading}>About</h2>
        <ol className="mt-6 space-y-6 border-l border-white/10 pl-6">
          {ABOUT.map((m) => (
            <li key={m.title}>
              <p className="text-sm text-amber-200/80">{m.year}</p>
              <h3 className="mt-0.5 text-lg text-white">{m.title}</h3>
              <p className="mt-1 leading-relaxed">{m.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16">
        <h2 className={heading}>Projects</h2>
        <ul className="mt-6 space-y-5">
          {PROJECTS.map((p) => (
            <li key={p.name} className="rounded-2xl border border-white/10 bg-white/3 p-6">
              <h3 className="text-xl text-white">{p.name}</h3>
              <p className="mt-1 text-sm text-white/50">
                {p.year} · {p.role} · {p.client}
              </p>
              <p className="mt-3 leading-relaxed">{p.text}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/70">
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-white/45">{p.tags.join(" · ")}</p>
              {(p.live.startsWith("http") || p.code) && (
                <p className="mt-4 flex flex-wrap gap-2">
                  {p.live.startsWith("http") && (
                    <a href={p.live} className={link}>
                      Visit {p.name} ↗
                    </a>
                  )}
                  {p.code && (
                    <a href={p.code} className={link}>
                      Code on GitHub ↗
                    </a>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className={heading}>Skills</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-3">
          {SKILL_GROUPS.map((g) => (
            <div key={g.name}>
              <dt className="text-white">{g.name}</dt>
              <dd className="mt-1 text-sm leading-relaxed">{g.items.map((i) => i.name).join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16">
        <h2 className={heading}>Contact</h2>
        <p className="mt-6 flex flex-wrap gap-2">
          <a href={`mailto:${PROFILE.links.email}`} className={link}>
            {PROFILE.links.email}
          </a>
          <a href={PROFILE.links.linkedin} className={link}>
            LinkedIn ↗
          </a>
          <a href={PROFILE.links.github} className={link}>
            GitHub ↗
          </a>
        </p>
      </section>
      </div>
    </article>
  );
}
