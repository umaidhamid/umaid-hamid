import { PROFILE } from "@/lib/content";

// A visitor's message → Umaid's inbox, sent through Resend from his own domain.
// Settings come from the server's environment: .env.local on this machine (kept out of git), and the host's
// environment variables on the live site. None of them reach the browser (no NEXT_PUBLIC_ prefix).

const MAX_BODY = 8_000; // bytes; the form sends far less
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;

// shortcut: the counts live in this server instance's memory and reset when it restarts; if the form is ever
// abused, add the host's rate limiting or a shared store (e.g. Redis) in front of it.
const perVisitor = new Map<string, number[]>();
let lastHour: number[] = [];
function limited(ip: string, now: number) {
  const mine = (perVisitor.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  lastHour = lastHour.filter((t) => now - t < 60 * 60_000);
  if (mine.length >= 3 || lastHour.length >= 20) return true; // 3 per visitor per 10 minutes, 20 an hour in all
  if (perVisitor.size > 5_000) perVisitor.clear(); // the map never grows without bound
  perVisitor.set(ip, [...mine, now]);
  lastHour.push(now);
  return false;
}

/** A trimmed string, or "" for anything that isn't one; `line` also folds newlines (no header injection). */
const text = (v: unknown, line = false) => (typeof v === "string" ? (line ? v.replace(/\s+/g, " ") : v).trim() : "");

/** Only this site's own pages may post here (a browser always sends Origin with a POST). */
function sameSite(req: Request) {
  const hosts = [req.headers.get("x-forwarded-host")?.split(",")[0].trim(), req.headers.get("host")];
  try {
    return hosts.includes(new URL(req.headers.get("origin") ?? "").host);
  } catch {
    return false; // no Origin, or "null"
  }
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!sameSite(req)) return fail(403, "Not allowed.");
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, "Send JSON.");
  const size = Number(req.headers.get("content-length"));
  if (!(size > 0 && size <= MAX_BODY)) return fail(413, "That message is too long.");

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "Bad request.");
  }
  if (!body || typeof body !== "object") return fail(400, "Bad request.");
  if (body.company) return Response.json({ ok: true }); // the hidden field only bots fill in: pretend, send nothing

  const name = text(body.name, true);
  const email = text(body.email, true);
  const message = text(body.message);
  if (!name || name.length > 80) return fail(400, "Please tell me your name (up to 80 characters).");
  if (email.length > 254 || !EMAIL.test(email)) return fail(400, "That email address doesn't look right.");
  if (message.length < 10 || message.length > 4000) return fail(400, "Please write between 10 and 4,000 characters.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  if (limited(ip, Date.now())) return fail(429, "That's a lot of messages! Please try again in a few minutes.");

  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || "Umaid's portfolio <contact@umaidhamid.in>"; // must be on the verified domain
  const to = process.env.MAIL_TO || PROFILE.links.email; // server-side only: visitors can't choose where mail goes
  if (!key) {
    console.error("contact: RESEND_API_KEY is not set");
    return fail(503, "Messages are switched off right now.");
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      // plain text only: nothing a visitor types can turn into HTML or links in the email
      body: JSON.stringify({ from, to: [to], reply_to: email, subject: `New message from ${name}`, text: `${name} <${email}> wrote on umaidhamid.in:\n\n${message}` }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("contact: Resend answered", res.status); // never log the message itself
      return fail(502, "Couldn't send it right now.");
    }
  } catch {
    console.error("contact: Resend didn't answer in time");
    return fail(502, "Couldn't send it right now.");
  }
  return Response.json({ ok: true });
}
