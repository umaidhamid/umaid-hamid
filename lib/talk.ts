import { PROFILE } from "./content";
import { sound } from "./sound";
import { ui, type Act, type Panel, type Shot } from "./ui";

// The conversation after the arrival: Umaid says something, the visitor picks an answer,
// and each answer can move the camera (shot), open a diary or screen (panel) and make Umaid act.
// Closing a panel leads to that node's `after`, so the talk always comes back to Umaid.

export type Choice = { label: string; go: string };
export type Node = { say: string; choices?: Choice[]; shot?: Shot; panel?: Panel; act?: Act; after?: string };

const projects: Choice = { label: "Show me your projects", go: "projects" };
const about: Choice = { label: "Tell me about yourself", go: "about" };
const skills: Choice = { label: "What are you good at?", go: "skills" };
const contact: Choice = { label: "How can I reach you?", go: "contact" };
const look: Choice = { label: "I'll look around a bit", go: "look" };
const chess: Choice = { label: "Fancy a game of chess?", go: "chess" };
const showOrContact: Choice[] = [
  { label: "Yes, show me your work", go: "projects" },
  { label: "Let's talk. How do I reach you?", go: "contact" },
  { label: "What's your tech stack?", go: "skills" },
];

export const NODES: Record<string, Node> = {
  hub: {
    say: "So, what brings you here today?",
    act: "wave",
    choices: [{ label: "I'm looking for a developer", go: "hiring" }, projects, about, skills, contact, chess, look],
  },
  hiring: {
    say: "Oh, nice! Tell me a little more. What are you planning to build?",
    act: "nod",
    choices: [
      { label: "A website", go: "fit-web" },
      { label: "A web app", go: "fit-app" },
      { label: "Something 3D and interactive", go: "fit-3d" },
      { label: "Not sure yet", go: "fit-unsure" },
    ],
  },
  "fit-web": { say: "A website? That's one of my favourite things to build: fast, clean and good-looking. Want to see a few?", act: "nod", choices: showOrContact },
  "fit-app": { say: "Web apps are where design meets real logic. I love that mix. Shall I show you some of my work?", act: "nod", choices: showOrContact },
  "fit-3d": { say: "Then you're standing in a good example. This whole room is code! Want to see more?", act: "wave", choices: showOrContact },
  "fit-unsure": { say: "No worries, most great projects start that way. We can figure it out together. Want to see what I've built so far?", act: "nod", choices: showOrContact },

  about: { say: "My diary is on the shelf. It holds a bit of my story. Here, have a look!", shot: "about", panel: "about", act: "point", after: "after-about" },
  projects: { say: "Each of these diaries is one of my projects. Flip through them!", shot: "projects", panel: "projects", act: "point", after: "after-projects" },
  skills: { say: "Here's what I work with. Take a look at the screen.", shot: "skills", panel: "skills", act: "point", after: "after-skills" },
  contact: { say: "Here's my card. Reach out anytime, I usually reply within a day.", shot: "contact", panel: "contact", act: "card", after: "after-contact" },
  chess: {
    say: `You play chess? Me too! I'm ${PROFILE.links.chess} on Chess.com. Challenge me and let's see what you've got.`,
    shot: "chess",
    panel: "chess",
    act: "nod",
    after: "after-chess",
  },

  "after-about": { say: "That's a little of my story. What else would you like to know?", act: "nod", choices: [projects, skills, contact, look] },
  "after-projects": {
    say: "Those are a few things I'm proud of. Did anything catch your eye?",
    act: "nod",
    choices: [
      { label: "I'd love to work with you", go: "contact" },
      { label: "What tech did you use?", go: "skills" },
      about,
      { label: "That's all, thanks!", go: "bye" },
    ],
  },
  "after-skills": { say: "I'm always learning something new. Want to see these skills in action?", act: "nod", choices: [projects, contact, about, look] },
  "after-contact": { say: "Looking forward to hearing from you! Is there anything else I can show you?", act: "nod", choices: [projects, about, chess, look, { label: "No, that's all. Bye!", go: "bye" }] },

  "after-chess": { say: "I'll be waiting for your challenge. Good luck! What else would you like to see?", act: "wave", choices: [projects, about, contact, look] },

  look: { say: "Go ahead, make yourself at home. Try the light switches, the curtains, the record player, the door… anything!", shot: "look", choices: [{ label: "I'm done looking around", go: "back" }] },
  back: { say: "Welcome back! What would you like to do next?", act: "nod", choices: [projects, about, skills, contact, chess, look] },
  bye: { say: `Thanks for stopping by, it was nice meeting you! Knock anytime. – ${PROFILE.firstName}`, act: "wave", choices: [look, { label: "Start over", go: "hub" }] },
};

/** Move the conversation to a node: Umaid speaks, the camera moves, a panel may open. */
export function go(id: string) {
  const n = NODES[id];
  if (!n) return;
  const now = performance.now();
  ui.set({
    talk: { node: id, at: now },
    heard: null,
    say: null,
    shot: n.shot ?? "talk",
    shotAt: now,
    panel: null, // panels open once the camera has arrived
    act: n.act ? { name: n.act, at: now } : null,
  });
  if (n.panel) {
    window.setTimeout(() => {
      const t = ui.get().talk;
      if (t?.node === id && t.at === now) {
        ui.set({ panel: n.panel });
        sound.flip();
      }
    }, PANEL_DELAY);
  }
}

/** Time after a node starts before its panel opens (the camera move takes about this long). */
export const PANEL_DELAY = 1700;
/** Typing speed of Umaid's lines, characters per second. */
export const TYPE_SPEED = 45;

/** The visitor picks an answer: it shows as their line, then Umaid replies. */
export function choose(c: Choice) {
  const node = ui.get().talk?.node;
  ui.set({ heard: { text: c.label, at: performance.now() } });
  sound.click();
  window.setTimeout(() => {
    if (ui.get().talk?.node === node) go(c.go); // unless the visitor scrolled away meanwhile
  }, 750);
}

/** The visitor closes a diary, screen or card: back to Umaid with a follow-up question. */
export function closePanel() {
  const node = NODES[ui.get().talk?.node ?? ""];
  sound.flip();
  go(node?.after ?? "back");
}
