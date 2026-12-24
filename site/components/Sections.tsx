/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { awards, moreWins } from "@/content/awards";
import { starters } from "@/content/agent";
import { missions, missionCountWord } from "@/content/experience";
import { projects } from "@/content/projects";
import { nav, profile, skills, story } from "@/content/site";
import { AgentButton, SectionLink } from "./Links";
import { Orbit } from "./Orbit";

const two = (n: number) => String(n).padStart(2, "0");
const vars = (v: Record<string, string | number>) => v as CSSProperties;

export function Nav() {
  return (
    <nav className="nav" aria-label="Sections">
      <span className="pill" aria-hidden="true" />
      {nav.map((n) => (
        <SectionLink key={n.id} to={n.id}>
          {n.label}
        </SectionLink>
      ))}
    </nav>
  );
}

export function Hero() {
  return (
    <section className="hero" id="home">
      <div className="l">
        <p className="hq hi mono">
          <q>{profile.quote}</q>
        </p>
        <h1 className="name" aria-label={profile.fullName}>
          {profile.name.map((word) => (
            <span className="row" key={word}>
              {[...word].map((ch, i) => (
                <span className="ch" aria-hidden="true" key={i} style={vars({ "--i": i, "--n": word.length })}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="role hi">
          {profile.rolePrefix}{" "}
          <span className="rot">
            {[...profile.roles, profile.roles[0]].map((r, i) => (
              <span key={i} aria-hidden={i === profile.roles.length ? true : undefined}>
                {r}
              </span>
            ))}
          </span>
        </div>
        <p className="lede hi">{profile.lede}</p>
        <AgentButton className="ask hi" cur="Ask">
          <span>Ask my AI agent anything about my work</span>
          <kbd>⌘K</kbd>
          <b>Ask</b>
        </AgentButton>
      </div>
      <div className="r">
        <div className="card3d starp hi">
          <canvas id="starp" aria-hidden="true" />
          <img src="/photo-crop.jpg" alt={profile.fullName} width={640} height={640} />
        </div>
        <div className="stats hi">
          {profile.stats.map((s) => (
            <div key={s.label}>
              <b data-n={s.value} data-p={s.prefix} data-s={s.suffix}>
                {s.prefix}
                {s.value}
                {s.suffix}
              </b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="cue mono" aria-hidden="true">
        scroll
        <i />
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about">
      <div className="about">
        <div className="mono eyebrow">about</div>
        <p className="story wide">
          {story.flatMap((part, i) =>
            part.grad
              ? [
                  <b className="grad w" key={i}>
                    {part.text}
                  </b>,
                ]
              : part.text.split(/\s+/).map((w, j) => (
                  <span className="w" key={`${i}-${j}`}>
                    {w}
                  </span>
                )),
          )}
        </p>
        <div className="systems">
          {skills.map((s) => (
            <div className="sysw" key={s.title}>
              <Orbit className="mini" rings={[s.icons]} r0={0.47} tilt={0.36}>
                <i className="sun" style={vars({ "--h": s.hue })} />
              </Orbit>
              <h3>{s.title}</h3>
              <p className="mono">{s.line}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Projects() {
  return (
    <section id="work">
      <div className="workhead">
        <div className="mono eyebrow">projects</div>
        <h2 className="rise">
          {missionWord(projects.length)} worlds.
          <br />
          Scroll to land on each one.
        </h2>
      </div>
      <div className="stage">
        <div className="beam" aria-hidden="true">
          <i />
        </div>
        <div className="count mono">
          <span id="cnt">01</span> / {two(projects.length)}
        </div>
        {projects.map((p) => (
          <article className="panel" key={p.slug}>
            <div className="media">
              <img className="bgi" src={`/projects/${p.slug}.jpg`} alt="" loading="lazy" />
              <img className="fgi" src={`/projects/${p.slug}.jpg`} alt={p.alt} loading="lazy" />
            </div>
            <div className="shade" />
            <Orbit className="pl" rings={p.orbit} r0={0.56} step={0.18} tilt={0.3}>
              <div className="globe" role="img" aria-label={`${p.name} logo`}>
                <i className="glyph" style={vars({ "--m": `url(/glyphs/glyph-${p.slug}.png)` })} />
              </div>
            </Orbit>
            <div className="copy">
              <span className="mono">{p.tag}</span>
              <div className="ttl">
                <h3>{p.name}</h3>
                {p.site ? (
                  <a className="visit" href={p.site} target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
                    </svg>
                    Visit site <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </div>
              <p>{p.blurb}</p>
              <div className="chips">
                {p.chips.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
            <div className="facts">
              {p.facts.map((f) => (
                <div key={f.small}>
                  <b>{f.big}</b>
                  <span>{f.small}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function missionWord(n: number) {
  return ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] ?? String(n);
}

const FLIGHT = "M20 150 C 220 150, 330 40, 500 70 S 780 170, 980 50";

export function Experience() {
  return (
    <section id="path">
      <div className="mis">
        <div className="mhead">
          <div className="mono eyebrow">experience</div>
          <h2>Mission log. {missionCountWord} flights so far.</h2>
        </div>
        <div className="mwrap">
          {missions.map((m, i) => (
            <article className="mz" key={m.company} style={vars({ "--h": m.hue })}>
              <div className="ghost" aria-hidden="true">
                {two(i + 1)}
              </div>
              <div className="patch" aria-hidden="true">
                <div className="disc">
                  <img className={m.logoFull ? "full" : undefined} src={m.logo} alt="" loading="lazy" />
                </div>
              </div>
              <div className="mtxt">
                <span className="mono">
                  Mission {two(i + 1)} · {m.dates}
                </span>
                <div className="ttl">
                  <h3>
                    {m.company}
                    {m.note ? (
                      <>
                        {" "}
                        <small>{m.note}</small>
                      </>
                    ) : null}
                  </h3>
                  {m.site ? (
                    <a className="visit" href={m.site} target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
                      </svg>
                      Visit site <span aria-hidden="true">↗</span>
                    </a>
                  ) : null}
                </div>
                <p className="role">{m.role}</p>
                <p>{m.summary}</p>
                <ul className="payload">
                  {m.stack.map(([label, icon]) => (
                    <li key={label}>
                      <i>
                        <img src={`/ic/${icon}.svg`} alt="" />
                      </i>
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
        <div className="traj" aria-hidden="true">
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
            <defs>
              <linearGradient id="tg" x1="0" x2="1">
                <stop offset="0" stopColor="#fde68a" />
                <stop offset=".5" stopColor="#22d3ee" />
                <stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
              <clipPath id="tclip" clipPathUnits="userSpaceOnUse">
                <rect id="tcr" x="0" y="-50" width="0" height="300" />
              </clipPath>
            </defs>
            <path className="tbg" d={FLIGHT} />
            <path className="tfg" clipPath="url(#tclip)" d={FLIGHT} />
          </svg>
          {missions.map((m) => (
            <i className="wp" key={m.company} style={vars({ "--h": m.hue })}>
              <span>
                {m.short} · {m.year}
              </span>
            </i>
          ))}
          <i className="probe" />
        </div>
      </div>
    </section>
  );
}

export function Awards() {
  const strip = moreWins.map((w) => [
    <span key={w}>{w}</span>,
    <i key={`${w}-s`}>✦</i>,
  ]);
  return (
    <section className="aw2" id="awards">
      <div className="awstage">
        <div className="awhead">
          <div className="mono eyebrow">awards · ten-plus wins</div>
          <span className="mono awcnt">
            <span id="awn">01</span> / {two(awards.length)}
          </span>
        </div>
        {awards.map((a, i) => (
          <article className="aws" key={a.title}>
            <svg className="awsvg" data-ar={a.ratio} role="img" aria-label={a.alt}>
              <defs>
                <mask id={`am${i}`} maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
                  <rect className="amf" rx="22" fill="#fff" opacity="0" />
                  <text className="amt" textAnchor="middle" dominantBaseline="central" fill="#fff">
                    {a.mask}
                  </text>
                </mask>
                <clipPath id={`ac${i}`}>
                  <rect className="amc" rx="22" />
                </clipPath>
              </defs>
              <g className="amg">
                <g mask={`url(#am${i})`}>
                  <image href={a.image} preserveAspectRatio="xMidYMid slice" clipPath={`url(#ac${i})`} />
                </g>
                <rect className="amb" rx="22" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" opacity="0" />
              </g>
            </svg>
            <img className="awfg" src={a.image} alt={a.alt} loading="lazy" />
            <div className="awinfo">
              <span className="mono">{a.where}</span>
              <div className="awrank grad">{a.rank}</div>
              <h3>{a.title}</h3>
              <p>{a.detail}</p>
            </div>
            <div className="awstat">
              <b>
                {a.stat.text ?? (
                  <>
                    {a.stat.prefix}
                    <i data-c={a.stat.count}>{a.stat.count?.toLocaleString("en-US")}</i>
                    {a.stat.suffix}
                  </>
                )}
              </b>
              <span>{a.stat.label}</span>
            </div>
          </article>
        ))}
      </div>
      <div className="ticker" aria-label="More wins">
        <div className="trow">
          {strip}
          <span aria-hidden="true" style={{ display: "contents" }}>
            {strip}
          </span>
        </div>
      </div>
    </section>
  );
}

export function AskSection() {
  return (
    <section className="agent" id="agent">
      <div className="bh" aria-hidden="true">
        <i className="disk" />
        <i className="halo" />
        <i className="core" />
        <span className="fr">
          <i className="disk" />
        </span>
        <div className="astro2">
          <svg viewBox="0 0 84 96">
            <use href="#astroSym" />
          </svg>
          <canvas className="sm" width={420} height={480} />
        </div>
      </div>
      <div className="mono eyebrow">ask ai</div>
      <h2 className="rise">
        Don&apos;t read my resume.
        <br />
        <span className="grad">Interview it.</span>
      </h2>
      <p className="lede">
        Your guide lives at the edge of a black hole and knows everything about my work. Call them from anywhere: the astronaut in the
        corner, or ⌘K. Pick a question, or ask your own, and it will answer and jump you to the source.
      </p>
      <div className="prompts">
        {starters.map((s, i) => (
          <AgentButton className="pr" cur="Ask" starter={i} key={s.q}>
            {s.q}
          </AgentButton>
        ))}
      </div>
    </section>
  );
}

export function Guide() {
  return (
    <div className="guide">
      <div className="tip" id="tip" aria-live="polite">
        Welcome aboard. Scroll to launch.
      </div>
      <AgentButton className="astro" cur="Drag or ask" toggle label="Open the AI agent. Drag to rotate.">
        <svg viewBox="0 0 84 96" aria-hidden="true">
          <use href="#astroSym" />
        </svg>
        <canvas className="sm" width={312} height={360} aria-hidden="true" />
      </AgentButton>
    </div>
  );
}

export function Preloader() {
  const lines = (
    <>
      {profile.name[0]}
      <br />
      {profile.name[1]}
    </>
  );
  return (
    <div id="pre" aria-hidden="true">
      <div className="pn">
        <div className="o">{lines}</div>
        <div className="f">{lines}</div>
      </div>
      <div className="mono">
        <span className="n">0</span>% · entering orbit
      </div>
    </div>
  );
}

/* The drawn spaceman (shown until, or instead of, the 3D one) and a shared gradient. */
export function SvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <linearGradient id="vz" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset=".5" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#0b0c1e" />
        </linearGradient>
      </defs>
      <symbol id="astroSym" viewBox="0 0 84 96">
        <path d="M60 10v-7" stroke="#cfd3e6" strokeWidth="2" />
        <circle cx="60" cy="3" r="3" fill="#ec4899" />
        <rect x="14" y="44" width="56" height="30" rx="10" fill="#8d92ad" />
        <rect x="6" y="50" width="18" height="11" rx="5.5" fill="#f4f5fb" transform="rotate(-28 15 55)" />
        <rect x="60" y="50" width="18" height="11" rx="5.5" fill="#f4f5fb" transform="rotate(28 69 55)" />
        <rect x="26" y="76" width="13" height="17" rx="6" fill="#f4f5fb" />
        <rect x="45" y="76" width="13" height="17" rx="6" fill="#f4f5fb" />
        <rect x="22" y="46" width="40" height="36" rx="13" fill="#f4f5fb" />
        <rect x="33" y="59" width="18" height="10" rx="3" fill="#1b1d3a" />
        <circle cx="39" cy="64" r="2" fill="#22d3ee" />
        <circle cx="45" cy="64" r="2" fill="#ec4899" />
        <circle cx="42" cy="28" r="24" fill="#f4f5fb" />
        <ellipse cx="42" cy="29" rx="17" ry="14" fill="url(#vz)" />
        <circle cx="36" cy="30" r="2.6" fill="#fff" />
        <circle cx="48" cy="30" r="2.6" fill="#fff" />
        <path d="M30 22q6-7 14-6" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </symbol>
    </svg>
  );
}
