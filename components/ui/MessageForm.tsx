"use client";

import { useState, type FormEvent } from "react";
import { PROFILE } from "@/lib/content";

// "Write to me": a short form that lands in Umaid's inbox. The browser only talks to this site's own server
// (app/api/contact), which holds the mail key and does the sending.

type Sent = { status: "idle" | "sending" | "error"; error?: string } | { status: "sent"; to: string };

const field =
  "mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-base text-white outline-none placeholder:text-white/30 focus:border-amber-300/70";

export default function MessageForm({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [state, setState] = useState<Sent>({ status: "idle" });

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      setState(res.ok ? { status: "sent", to: String(data.email) } : { status: "error", error: out.error });
    } catch {
      setState({ status: "error" });
    }
  };

  const panel = "fade-in w-[min(28rem,92vw)] rounded-3xl border border-white/15 bg-[#121317]/90 p-7 text-white shadow-2xl pointer-fine:backdrop-blur-xl";
  if (state.status === "sent")
    return (
      <div className={panel} role="status">
        <p className="text-xs font-semibold tracking-[0.3em] text-amber-300/90 uppercase">Message sent</p>
        <h2 className="mt-2 text-2xl font-semibold">Got it, thank you!</h2>
        <p className="mt-2 text-white/65">
          I&apos;ll reply to <span className="text-white">{state.to}</span> soon, usually within a day.
        </p>
        <button onClick={onDone} className="mt-6 w-full rounded-full bg-white py-2.5 text-sm font-medium text-black hover:bg-white/90">
          Back to the conversation
        </button>
      </div>
    );

  return (
    <form onSubmit={send} className={panel}>
      <p className="text-xs font-semibold tracking-[0.3em] text-amber-300/90 uppercase">Write to me</p>
      <h2 className="mt-2 text-2xl font-semibold">Send me a message</h2>
      <p className="mt-1 text-sm text-white/55">It goes straight to my inbox. I usually reply within a day.</p>

      <div className="mt-5 space-y-3">
        <label className="block text-xs text-white/60">
          Your name
          <input name="name" required maxLength={80} autoComplete="name" className={field} />
        </label>
        <label className="block text-xs text-white/60">
          Your email
          <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
        </label>
        <label className="block text-xs text-white/60">
          Message
          <textarea name="message" required minLength={10} maxLength={4000} rows={4} placeholder="Tell me what you're building…" className={`${field} resize-none`} />
        </label>
        {/* people never see this field; bots fill in every field they find */}
        <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute h-px w-px opacity-0" style={{ left: -9999 }} />
      </div>

      {state.status === "error" && (
        <p role="alert" className="mt-3 text-sm text-rose-300">
          {state.error ?? "Couldn't send it."} You can also email me at {PROFILE.links.email}.
        </p>
      )}

      <button
        disabled={state.status === "sending"}
        className="mt-5 w-full rounded-full bg-linear-to-r from-amber-200 to-amber-400 py-3 font-semibold text-black transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-60"
      >
        {state.status === "sending" ? "Sending…" : "Send message"}
      </button>
      <button type="button" onClick={onBack} className="mt-2 w-full rounded-full border border-white/20 py-2.5 text-sm hover:bg-white/10">
        Back to my card
      </button>
    </form>
  );
}
