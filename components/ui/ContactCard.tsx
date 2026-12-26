"use client";

import { useEffect, useState } from "react";
import { PROFILE } from "@/lib/content";
import MessageForm from "./MessageForm";

const LABELS: Record<string, string> = { email: "Email", phone: "Call", github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram", chess: "Chess.com" };
/** Where each kind of link goes, and how it reads on the card. */
const href = (k: string, v: string) => (k === "email" ? `mailto:${v}` : k === "phone" ? `tel:${v.replace(/\s/g, "")}` : k === "chess" ? `https://www.chess.com/member/${v}` : v);
const pretty = (k: string, v: string) => (k === "email" || k === "phone" ? v : k === "chess" ? `chess.com/member/${v}` : v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));
const ON_CARD = ["email", "phone", "linkedin", "github"]; // the rest are buttons below (the card is small)

/** Umaid's business card: arrives face down, flips over to his details. */
export default function ContactCard({ onClose }: { onClose: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [writing, setWriting] = useState(false);
  const links = Object.entries(PROFILE.links).filter(([, url]) => url);
  const initials = PROFILE.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  useEffect(() => {
    const id = window.setTimeout(() => setFlipped(true), 700);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.links.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the mail link still works
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 grid place-items-center bg-black/40 p-4 pointer-fine:backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Contact card">
      {writing ? (
        <MessageForm onBack={() => setWriting(false)} onDone={onClose} />
      ) : (
      <div className="fade-in flex flex-col items-center gap-6">
        <button className="card3d" onClick={() => setFlipped((f) => !f)} aria-label="Flip the card">
          <div className={`card3d-inner ${flipped ? "card3d-flipped" : ""}`}>
            <div className="card3d-face card3d-front">
              <span className="font-hand text-6xl text-[#e6c88a]">{initials}</span>
              <span className="mt-2 text-[11px] tracking-[0.35em] text-[#e6c88a]/80 uppercase">{PROFILE.name}</span>
            </div>
            <div className="card3d-face card3d-back">
              <p className="font-hand text-4xl text-stone-800">{PROFILE.name}</p>
              <p className="font-serif text-sm text-stone-500 italic">{PROFILE.role} developer</p>
              <div className="my-3 h-px w-16 bg-stone-400/60" />
              <ul className="space-y-1 font-serif text-sm text-stone-700">
                {links
                  .filter(([k]) => ON_CARD.includes(k))
                  .map(([k, v]) => (
                    <li key={k}>{pretty(k, v)}</li>
                  ))}
              </ul>
            </div>
          </div>
        </button>
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={() => setWriting(true)} className="rounded-full bg-linear-to-r from-amber-200 to-amber-400 px-5 py-2 text-sm font-semibold text-black hover:brightness-105">
            ✉ Write to me
          </button>
          {links.map(([k, v]) => (
            <a
              key={k}
              href={href(k, v)}
              target={k === "email" || k === "phone" ? undefined : "_blank"}
              rel="noreferrer"
              className="rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm text-white pointer-fine:backdrop-blur-md hover:bg-white/20"
            >
              {LABELS[k] ?? k} {k === "email" || k === "phone" ? "" : "↗"}
            </a>
          ))}
          {PROFILE.links.email && (
            <button onClick={copyEmail} className="rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm text-white pointer-fine:backdrop-blur-md hover:bg-white/20">
              {copied ? "Copied ✓" : "Copy email"}
            </button>
          )}
          <button onClick={onClose} className="rounded-full bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90">
            Back to the conversation
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
