import { PROFILE } from "./content";

// The voiceover: every line of the conversation is spoken by the browser's own speech engine (Web Speech API), so
// there are no recordings to download and any new line is voiced automatically. Umaid and the visitor each get
// their own voice: the best-sounding English voices the device has (natural/neural ones first, and an Indian
// English man for Umaid where there is one). It only speaks while the Sound button is on.

export type Speaker = "umaid" | "visitor" | "inside";

const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|eddy|\bflo\b|reed|rocko|sandy|shelley/i;
const MALE = /prabhat|rishi|ravi|hemant|madhur|kunal|andrew|brian|guy|christopher|eric|roger|steffan|ryan|thomas|daniel|aaron|arthur|fred|david|mark|george|james|oliver|william|liam|evan|nathan|\bmale/i;
const FEMALE = /neerja|veena|swara|heera|kalpana|lekha|aria|jenny|\bava\b|emma|michelle|sonia|libby|maisie|samantha|karen|moira|tessa|fiona|victoria|allison|susan|zira|hazel|serena|\bkate\b|female|google us english/i;

/** How well a voice suits a speaker: the right kind of voice first, then how natural it sounds. */
function rank(v: SpeechSynthesisVoice, man: boolean, indian: boolean) {
  if (!/^en/i.test(v.lang) || NOVELTY.test(v.name)) return -1e9;
  const he = MALE.test(v.name);
  const she = FEMALE.test(v.name);
  let s = man ? (he ? 8 : she ? -20 : 0) : she ? 8 : he ? -20 : 0;
  if (/natural|neural|online|enhanced|premium/i.test(v.name)) s += 6; // the human-sounding ones
  else if (/google/i.test(v.name)) s += 3;
  if (indian && /IN$/i.test(v.lang)) s += 4;
  else if (/(GB|US)$/i.test(v.lang)) s += 2;
  return s;
}

/** The line as it should sound: his name spelled the way it's said, no signature, no underscores. */
const spoken = (text: string) =>
  text
    .replace(/\s+–\s+\S+$/, "")
    .replace(/_/g, " ")
    .replaceAll(PROFILE.firstName, "Oo-maid");

class Voice {
  talking = false; // Umaid's voice is sounding (his mouth follows it)
  busy = false; // anyone's is (the music dips)
  private ok = typeof window !== "undefined" && "speechSynthesis" in window;
  private on = false;
  private umaid?: SpeechSynthesisVoice;
  private visitor?: SpeechSynthesisVoice;
  private last: { key: string; who: Speaker } | null = null;
  private timer = 0;
  private listening = false;

  /** Whether lines are being voiced: the sound is on and this browser can speak. */
  get active() {
    return this.on && this.ok;
  }

  /** Called from a click (the Sound button, the record player): browsers, iOS especially, only allow speech that starts from one. */
  unlock() {
    if (!this.ok) return;
    this.on = true;
    if (!this.listening) {
      this.listening = true;
      speechSynthesis.addEventListener("voiceschanged", () => this.choose());
      window.addEventListener("pagehide", () => speechSynthesis.cancel()); // some browsers keep talking after you leave
    }
    this.choose();
    const silence = new SpeechSynthesisUtterance(" ");
    silence.volume = 0;
    speechSynthesis.speak(silence);
  }

  stop() {
    this.on = false;
    this.last = null;
    window.clearTimeout(this.timer);
    if (this.ok) speechSynthesis.cancel();
    this.talking = this.busy = false;
  }

  private choose() {
    const all = speechSynthesis.getVoices();
    const best = (man: boolean, indian: boolean, not?: SpeechSynthesisVoice) =>
      all.filter((v) => v !== not && rank(v, man, indian) > -1e9).sort((a, b) => rank(b, man, indian) - rank(a, man, indian))[0];
    this.umaid = best(true, true);
    this.visitor = best(false, false, this.umaid) ?? this.umaid;
  }

  /**
   * Speaks a line, once (by its key). A new line cuts off the one before, except that Umaid's reply waits for the
   * visitor to finish what they're saying, as in a real conversation, and a line `after` the last waits for it too.
   */
  say(key: string, text: string, who: Speaker, after = false) {
    if (!this.active || this.last?.key === key) return;
    if (!this.umaid) this.choose();
    const queued = after || (this.last?.who === "visitor" && who !== "visitor");
    this.last = { key, who };
    const voice = who === "visitor" ? this.visitor : this.umaid;
    // a sentence at a time: Chrome cuts long utterances off, and each sentence ends with a natural pause
    const sentences = spoken(text).match(/[^.!?…]+[.!?…]*/g) ?? [text];
    const lines = sentences.map((part) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      if (voice) [u.voice, u.lang] = [voice, voice.lang];
      u.rate = who === "visitor" ? 1.04 : 0.98;
      // one voice for both (some phones have just one): lift the visitor's; and keep Umaid's low if it isn't a man's
      u.pitch = who === "visitor" ? (voice === this.umaid ? 1.25 : 1) : voice && !MALE.test(voice.name) ? 0.82 : 1;
      u.volume = who === "inside" ? 0.55 : 1; // through the door
      u.onstart = () => {
        this.busy = true;
        this.talking = who === "umaid";
      };
      u.onend = u.onerror = () => (this.talking = this.busy = false);
      return u;
    });
    const speak = () => {
      speechSynthesis.resume(); // Chrome can be left paused
      for (const u of lines) speechSynthesis.speak(u);
    };
    window.clearTimeout(this.timer);
    if (queued) return speak();
    speechSynthesis.cancel();
    this.timer = window.setTimeout(speak, 60); // speaking straight after cancelling is sometimes dropped (Chrome)
  }
}

// kept on globalThis so a hot reload in development doesn't leave a second voice talking
const g = globalThis as { __voice?: Voice };
export const voice = (g.__voice ??= new Voice());
