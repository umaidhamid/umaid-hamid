"use client";

import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/lib/content";
import { sound } from "@/lib/sound";
import { DIALOGUE, INTRO_END, live, range } from "@/lib/story";
import { NODES, TYPE_SPEED, choose, closePanel, go } from "@/lib/talk";
import { ui, useUI } from "@/lib/ui";
import { voice } from "@/lib/voice";
import Book from "./ui/Book";
import ChessCard from "./ui/ChessCard";
import ContactCard from "./ui/ContactCard";
import MusicToast from "./ui/MusicToast";
import SkillsPanel from "./ui/SkillsPanel";
import Stepper from "./ui/Stepper";

// Frosted glass only with a mouse: on phones, re-blurring the moving 3D view behind every pill each frame costs
// more than it's worth there, so they get slightly darker glass instead.
const pill =
  "pointer-events-auto rounded-full border border-white/15 bg-black/55 px-4 py-2 text-sm text-white pointer-fine:backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white";

const NAV = [
  { label: "About", go: "about" },
  { label: "Projects", go: "projects" },
  { label: "Skills", go: "skills" },
  { label: "Contact", go: "contact" },
  { label: "Chess", go: "chess" },
  { label: "Look around", go: "look" },
];
// what the phone stepper walks through after the arrival: the greeting, then each section in nav order
const STOPS = ["hub", ...NAV.filter((n) => n.go !== "look").map((n) => n.go)];

/** Arrival progress for the overlay, on its own animation frame (so the 3D scene never re-renders). */
function useProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setP((prev) => (Math.abs(prev - live.current) > 2e-4 ? live.current : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return p;
}

/**
 * The time: refreshed every frame until `until` (while a line types out), then twice a second. Re-rendering the
 * overlay every frame while nothing on it moves was a steady cost on phones all through the conversation.
 */
function useNow(until: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let raf = 0;
    let id = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t < until) raf = requestAnimationFrame(tick);
      else id = window.setInterval(() => setNow(performance.now()), 500);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [until]);
  return now;
}

const typing = (text: string) => (text.length / TYPE_SPEED) * 1000; // how long a line takes to type out, ms

export default function Overlay() {
  const p = useProgress();
  const soundOn = useUI((s) => s.sound);
  const hover = useUI((s) => s.hover);
  const holding = useUI((s) => s.inspect);
  const talk = useUI((s) => s.talk);
  const heard = useUI((s) => s.heard);
  const said = useUI((s) => s.say);
  const panel = useUI((s) => s.panel);
  const ready = useUI((s) => s.ready);
  // frame by frame only while something types out: his line (and the look-around hint after it), the visitor's
  // answer, an extra line
  const saying = talk ? NODES[talk.node] : null;
  const until =
    panel || holding
      ? 0
      : Math.max(talk && saying ? talk.at + typing(saying.say) + 2600 : 0, heard ? heard.at + 800 : 0, said ? said.at + Math.max(typing(said.text), 3200) : 0);
  const now = useNow(until);
  const [fading, setFading] = useState(false);
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches); // a touch screen
  const tip = useRef<HTMLDivElement>(null);

  // the hover label follows the cursor
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (tip.current) tip.current.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // an extra line goes away once it has been read (it may start a little later, e.g. after the doorbell)
  useEffect(() => {
    if (!said) return;
    const id = window.setTimeout(() => ui.get().say === said && ui.set({ say: null }), said.at + 3200 - performance.now());
    return () => window.clearTimeout(id);
  }, [said]);

  // no scrolling while loading, holding something or reading a diary (scrolling up would walk you out); on a touch
  // screen not during the conversation either: there a swipe looks around the room (the back button leaves)
  const talking = !!talk;
  useEffect(() => {
    document.documentElement.style.overflow = !ready || holding || panel || (talking && coarse) ? "hidden" : "";
  }, [ready, holding, panel, talking, coarse]);

  const toggleSound = () => {
    if (soundOn) sound.disable();
    else {
      sound.enable();
      sound.setMusic(ui.get().music);
    }
    ui.set({ sound: !soundOn });
  };

  // skip the arrival with a quick fade instead of flying through it
  const skip = () => {
    setFading(true);
    window.setTimeout(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      live.target = live.current = INTRO_END;
      window.setTimeout(() => setFading(false), 150);
    }, 380);
  };

  // what's being said right now (each line has a key, so the voiceover speaks it once)
  const node = talk ? NODES[talk.node] : null;
  let line: { key: string; who: string; text: string; shown: number } | null = null;
  let choicesReady = false;
  if (node && talk) {
    if (heard && heard.at >= talk.at && now - heard.at < 800) line = { key: `h${heard.at}`, who: "You", text: heard.text, shown: 1 };
    else if (said && said.at >= talk.at && now < said.at + 3200)
      line = { key: `s${said.at}`, who: PROFILE.firstName, text: said.text, shown: (now - said.at) / ((said.text.length / TYPE_SPEED) * 1000) };
    else {
      const shown = (now - talk.at) / ((node.say.length / TYPE_SPEED) * 1000);
      line = { key: `n${talk.node}${talk.at}`, who: PROFILE.firstName, text: node.say, shown };
      choicesReady = shown >= 1 && !heard;
    }
  } else {
    const i = DIALOGUE.findIndex((l) => p >= l.from && p < l.to);
    const scripted = DIALOGUE[i];
    if (said && now >= said.at && now < said.at + 3200)
      line = { key: `s${said.at}`, who: said.who ?? PROFILE.firstName, text: said.text, shown: (now - said.at) / ((said.text.length / TYPE_SPEED) * 1000) };
    else if (scripted) line = { key: `d${i}`, who: scripted.who, text: scripted.text, shown: range(p, scripted.from, scripted.from + (scripted.to - scripted.from) * 0.35) };
  }
  const looking = talk?.node === "look" && choicesReady && now - talk.at > (node!.say.length / TYPE_SPEED) * 1000 + 2500;

  // the voiceover: each line is spoken as it starts to appear, while the sound is on. Going forward through the
  // arrival (and from its last line into the first question) one line lets the one before finish: it's one speech.
  const spoken = soundOn && line && line.shown > 0 ? line : null;
  const [vKey, vText, vWho] = [spoken?.key, spoken?.text, spoken?.who];
  const lastKey = useRef("");
  useEffect(() => {
    if (!vKey || !vText || !vWho) return;
    const prev = lastKey.current;
    const onward = prev[0] === "d" && (vKey[0] === "d" ? +vKey.slice(1) > +prev.slice(1) : vKey.startsWith("nhub"));
    lastKey.current = vKey;
    voice.say(vKey, vText, vWho === "You" ? "visitor" : vWho === "From inside" ? "inside" : "umaid", onward);
  }, [vKey, vText, vWho]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 font-sans text-white">
      <button onClick={toggleSound} aria-pressed={soundOn} className={`${pill} absolute top-5 left-5`}>
        {soundOn ? "🔊 Sound on" : "🔈 Sound off"}
      </button>

      {!talk && p < 0.03 && (
        <div className="fade-in absolute bottom-10 left-1/2 -translate-x-1/2 text-center">
          <p className="animate-bounce text-sm tracking-widest text-white/75 uppercase">
            <span className="sm:hidden">Swipe or tap ↓ to knock</span>
            <span className="hidden sm:inline">Scroll to knock ↓</span>
          </p>
          {!soundOn && <p className="mt-2 text-xs text-white/55">Tip: turn the sound on, top left, for the full experience</p>}
        </div>
      )}

      {talk ? (
        <nav className="pointer-events-auto absolute top-5 left-1/2 hidden -translate-x-1/2 gap-1 rounded-full border border-white/15 bg-black/55 p-1 text-sm pointer-fine:backdrop-blur-md sm:flex">
          {NAV.map((n) => (
            <button
              key={n.go}
              onClick={() => go(n.go)}
              className={`rounded-full px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-white ${talk.node === n.go ? "bg-white text-black" : "hover:bg-white/15"}`}
            >
              {n.label}
            </button>
          ))}
        </nav>
      ) : (
        <button onClick={skip} className={`${pill} absolute top-5 right-5`}>
          Skip intro →
        </button>
      )}

      {line && !holding && !panel && !looking && (
        <div className="fade-in absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 w-[min(760px,94vw)] -translate-x-1/2 rounded-2xl border border-white/10 bg-black/75 p-4 sm:bottom-8 sm:p-5 pointer-fine:backdrop-blur-md">
          <p className={`mb-1 text-xs font-semibold tracking-widest uppercase ${line.who === "You" ? "text-sky-300" : "text-amber-300"}`}>{line.who}</p>
          <p className="sr-only">{line.text}</p>
          <p aria-hidden className="min-h-7 text-base leading-relaxed sm:text-lg">
            {line.text.slice(0, Math.ceil(line.text.length * Math.min(1, Math.max(0, line.shown))))}
          </p>
          {choicesReady && node?.choices && (
            // on a phone the answers sit two to a row, so the box doesn't cover half the room
            <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:flex sm:flex-wrap">
              {node.choices.map((c, i) => (
                <button
                  key={c.label}
                  onClick={() => {
                    navigator.vibrate?.(8); // a tiny tick under the finger (Android)
                    choose(c);
                  }}
                  className="fade-in pointer-events-auto rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-left text-[13px] leading-snug text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white max-sm:last:odd:col-span-2 sm:rounded-full sm:px-4 sm:text-sm"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {looking && node?.choices && (
        <div className="fade-in absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 flex w-max sm:bottom-8 max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-3xl border border-white/15 bg-black/65 py-2 pr-2 pl-5 text-sm pointer-fine:backdrop-blur-md sm:rounded-full">
          <span>
            Drag to look around · <span className="sm:hidden">pinch to zoom · tap</span>
            <span className="hidden sm:inline">scroll to zoom · click</span> things to use them
          </span>
          <button onClick={() => choose(node.choices![0])} className={`${pill} shrink-0 bg-white/15 whitespace-nowrap`}>
            Done looking
          </button>
        </div>
      )}

      {ready && !panel && !holding && <Stepper p={p} node={talk?.node ?? null} stops={STOPS} />}
      {ready && <MusicToast />}

      {/* label next to the cursor for whatever it points at */}
      <div ref={tip} className="fixed top-0 left-0 will-change-transform">
        {hover && !holding && !panel && <span className="rounded-md bg-black/80 px-2.5 py-1 text-xs whitespace-nowrap text-white shadow-lg">{hover}</span>}
      </div>

      {holding && <div className="fade-in absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_28%,rgba(0,0,0,0.55)_100%)]" />}
      {holding && (
        <div className="fade-in absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 flex w-max sm:bottom-8 max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-3xl border border-white/15 bg-black/65 py-2 pr-2 pl-5 text-sm pointer-fine:backdrop-blur-md sm:rounded-full">
          <span>
            Drag to turn it · <span className="sm:hidden">tap anywhere to put it back</span>
            <span className="hidden sm:inline">click anywhere or press Esc to put it back</span>
          </span>
          <button onClick={() => ui.set({ inspect: null })} className={`${pill} shrink-0 bg-white/15 whitespace-nowrap`}>
            Put it back
          </button>
        </div>
      )}

      {panel === "about" && <Book kind="about" onClose={closePanel} />}
      {panel === "projects" && <Book kind="projects" onClose={closePanel} />}
      {panel === "skills" && <SkillsPanel onClose={closePanel} />}
      {panel === "contact" && <ContactCard onClose={closePanel} />}
      {panel === "chess" && <ChessCard onClose={closePanel} />}

      <div className={`absolute inset-0 bg-black transition-opacity duration-300 ${fading ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
