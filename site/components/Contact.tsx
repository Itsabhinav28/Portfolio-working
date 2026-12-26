"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { booking, emailjs, profile, showCall } from "@/content/site";
import { startContactScene } from "@/lib/contact-scene";
import { prefersReducedMotion, runtime } from "@/lib/runtime";
import { SectionLink } from "./Links";

const TOPICS = ["a role on our team", "a project idea", "a collaboration", "your work"];

type Status = { text: string; busy?: boolean };

const sentAt = () =>
  new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }) + " IST";

const timeThere = () => new Intl.DateTimeFormat("en-US", { timeZone: booking.timeZone, hour: "numeric", minute: "2-digit" }).format(new Date());
const CALL_LINE = "30 minutes on Google Meet. Pick any time that suits you.";

/* the inline fields grow with what is typed, so a long name or email is never cut off */
const fit = (e: FormEvent<HTMLInputElement>) => {
  const el = e.currentTarget;
  el.style.width = el.value.length > 10 ? `calc(${el.value.length * 1.12}ch + 0.6em)` : "";
};

export function Contact() {
  const [status, setStatus] = useState<Status>({ text: "" });
  const [copied, setCopied] = useState<"" | "ok" | "manual">("");
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const mailRef = useRef<HTMLAnchorElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const linesRef = useRef<HTMLCanvasElement>(null);
  const globeRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const callRef = useRef<HTMLAnchorElement>(null);
  const scene = useRef<ReturnType<typeof startContactScene> | null>(null);
  const [clock, setClock] = useState("");
  const [call, setCall] = useState(CALL_LINE);
  const callTimer = useRef(0);

  useEffect(() => {
    scene.current = startContactScene({ section: sectionRef.current!, lines: linesRef.current!, globe: globeRef.current!, tag: tagRef.current!, button: callRef.current });
    const tick = () => setClock(timeThere());
    tick();
    const t = window.setInterval(tick, 15000);
    /* coming back from the booking page with the back button */
    const back = () => setCall(CALL_LINE);
    window.addEventListener("pageshow", back);
    return () => {
      scene.current?.stop();
      window.clearInterval(t);
      window.clearTimeout(callTimer.current);
      window.removeEventListener("pageshow", back);
    };
  }, []);

  /* a pulse runs along the signal to Delhi, then Google's booking page opens */
  const book = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || prefersReducedMotion()) return;
    e.preventDefault();
    scene.current?.pulse();
    setCall("Connected. Opening the calendar…");
    window.clearTimeout(callTimer.current);
    callTimer.current = window.setTimeout(() => {
      window.location.assign(booking.url);
    }, 1250);
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.busy) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const org = String(data.get("org") ?? "").trim();
    const topic = String(data.get("topic") ?? TOPICS[0]);
    const email = String(data.get("email") ?? "").trim();
    const note = String(data.get("note") ?? "").trim();
    /* a field people cannot see: only bots fill it */
    if (String(data.get("website") ?? "")) return;

    if (!name) {
      setStatus({ text: "Add your name so Abhinav knows who is calling." });
      nameRef.current?.focus();
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setStatus({ text: "Add an email address he can reply to." });
      emailRef.current?.focus();
      return;
    }

    const message = `Hi Abhinav, I'm ${name}${org ? ` from ${org}` : ""}. I'd like to talk about ${topic}. Reach me at ${email}.${note ? `\n\n${note}` : ""}`;
    setStatus({ text: "Transmitting…", busy: true });
    runtime.signal?.();
    scene.current?.pulse();

    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: emailjs.serviceId,
          template_id: emailjs.templateId,
          user_id: emailjs.publicKey,
          template_params: {
            from_name: org ? `${name} (${org})` : name,
            from_email: email,
            message,
            /* when it was sent, in Indian time. The same value goes under the names templates commonly use, so whichever one the template has gets filled. */
            ...Object.fromEntries(["time", "date", "received_on", "sent_at", "timestamp"].map((k) => [k, sentAt()])),
          },
        }),
      });
      if (!res.ok) throw new Error(`EmailJS ${res.status}: ${(await res.text()).slice(0, 200)}`);
      form.reset();
      form.querySelectorAll<HTMLInputElement>(".say input").forEach((el) => (el.style.width = ""));
      setStatus({ text: "Signal received. Abhinav will reply to your email soon." });
    } catch (err) {
      /* say why in the console: the usual cause is the mail account behind EmailJS needing to be reconnected */
      console.error("Contact form could not send directly.", err);
      /* the mail service is down or blocked: hand the finished message to the visitor's own mail app */
      const href = `mailto:${profile.email}?subject=${encodeURIComponent(`Hello from ${name}${org ? ` (${org})` : ""}`)}&body=${encodeURIComponent(message)}`;
      setStatus({ text: "Couldn't send from here, so your message is ready in a new email. Press send there." });
      window.setTimeout(() => (window.location.href = href), prefersReducedMotion() ? 0 : 600);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied("ok");
    } catch {
      const node = mailRef.current?.firstChild;
      if (node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setCopied("manual");
    }
    window.setTimeout(() => setCopied(""), 1800);
  }

  return (
    <section className="contact" id="contact" ref={sectionRef}>
      <canvas className="lines" ref={linesRef} aria-hidden="true" />
      <div className="mono eyebrow">contact</div>
      <h2 className="rise">
        Let&apos;s get on the
        <br />
        <span className="grad">same wavelength.</span>
      </h2>
      <div className="earth">
        <canvas ref={globeRef} role="img" aria-label={`A globe turning to India, with a light on ${booking.city}, where Abhinav is`} />
      </div>
      <div className="here" ref={tagRef}>
        <span>
          <b>{booking.city}, India</b>
          <small>{clock ? `${clock} here now` : ""}</small>
        </span>
      </div>
      {showCall ? (
        <div className="callrow">
          <a ref={callRef} className="mag pri" href={booking.url} onClick={book}>
            Book a call
          </a>
          <p role="status">{call}</p>
        </div>
      ) : null}
      <form className="tx" id="tx" noValidate onSubmit={onSubmit}>
        <p className="say">
          Hi Abhinav, I&apos;m <input ref={nameRef} id="c-name" onInput={fit} name="name" type="text" placeholder="your name" aria-label="Your name" autoComplete="name" maxLength={80} />{" "}
          from <input id="c-org" onInput={fit} name="org" type="text" placeholder="company or team" aria-label="Company or team" autoComplete="organization" maxLength={80} />. I&apos;d like to talk
          about{" "}
          <select id="c-topic" name="topic" aria-label="Topic" defaultValue={TOPICS[0]}>
            {TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          . Reach me at <input ref={emailRef} id="c-email" onInput={fit} name="email" type="email" placeholder="your email" aria-label="Your email" autoComplete="email" maxLength={120} />.
        </p>
        <input className="sr" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div className="cta">
          <textarea id="c-note" name="note" rows={1} maxLength={2000} placeholder="Anything else? Optional." aria-label="Anything else? Optional." />
          <button className="mag pri" type="submit" data-cur="Send" disabled={status.busy}>
            {status.busy ? "Transmitting…" : "Transmit signal"}
          </button>
        </div>
        <span className="mono tx-msg" role="status">
          {status.text}
        </span>
      </form>
      <div className="reach">
        <div className="rmail">
          <span className="mono">Or write to me directly</span>
          <p>
            <a ref={mailRef} className="biglink" href={`mailto:${profile.email}`} data-cur="Write">
              {profile.email}
              <i aria-hidden="true">↗</i>
            </a>
            <button type="button" className={`cpy${copied ? " ok" : ""}`} onClick={copy}>
              {copied === "ok" ? "Copied ✓" : copied === "manual" ? "Press ⌘C" : "Copy"}
            </button>
          </p>
        </div>
        <nav className="soc" aria-label="Elsewhere">
          <span className="mono">Elsewhere</span>
          {profile.socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" data-cur="Open">
              {s.label}
              <i aria-hidden="true">↗</i>
            </a>
          ))}
        </nav>
      </div>
      <footer className="mono">
        <span>
          © {new Date().getFullYear()} {profile.fullName}. <a href="/credits">Credits</a>
        </span>
        <SectionLink to="home">Back to top</SectionLink>
        <span>{profile.location}</span>
      </footer>
    </section>
  );
}
