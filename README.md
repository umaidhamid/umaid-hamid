# Umaid Hamid · 3D portfolio

An interactive portfolio you walk into. Knock on the door, step into a beach-side penthouse and talk to Umaid's 3D avatar. Your choices in the conversation lead to diaries with his story and projects, a skills screen, a contact card and a game of chess.

![Umaid's avatar waving from his desk](public/projects/this-room.webp)

**Site:** [umaidhamid.in](https://umaidhamid.in) · **Built with:** Next.js 16, React 19, TypeScript, three.js with React Three Fiber, Tailwind CSS 4, Web Audio, Resend

## The experience

- **Arrival:** scrolling walks you to the door. You knock three times and hear "Come in!". The camera sweeps the room, then Umaid turns his chair to greet you. However fast you scroll, each moment plays at its own pace; *Skip intro* jumps straight to him.
- **Conversation:** Umaid speaks and you pick an answer. Each choice moves the camera, makes him gesture and can open a panel. Closing the panel brings the talk back to him.
- **Diaries:** *About me* tells his story year by year. *Projects* gives each project a spread with a screenshot, features, tech and a link. Both open as books whose pages fold over like paper: drag a corner (it lifts as the mouse nears it), swipe on a phone, tap near the edge, or use the arrow keys.
- **Skills:** a wall TV and an on-screen panel that stay in sync.
- **Contact:** a business card that flips over, and a *Write to me* form that emails Umaid.
- **Chess:** live ratings from Chess.com and a one-click challenge.
- **Look around:** drag (or swipe) to look, and pinch to zoom in and out (on a laptop: pinch the trackpad, or scroll in *Look around*). The light switches, curtains, record player, fireplace, doorbell and ukulele all work, and some objects can be picked up. Turn round to the front door to close it, lock it with its smart lock, unlock it and open it again.
- **Sound:** made in code with the Web Audio API: knocks, footsteps, waves, the fire and music. It's off until the visitor turns it on, and the music stays off until they ask for it: once they're inside, a notification offers it, and the record player turns it on and off.
- **Voiceover:** with the sound on, every line is spoken by the browser's own speech engine (Web Speech API). Umaid and the visitor each have their own voice, the most natural ones the device offers (an Indian English man for Umaid where there is one). They take turns, and the music dips while they talk.
- **Phones:** back and forward buttons on the left step through the story. In the room a swipe looks around and two fingers zoom, the answers sit two to a row, and the diaries show one page at a time, turned with a swipe.
- **Without 3D:** search engines, link previews and screen readers get the whole portfolio as plain HTML (`components/Profile.tsx`). A device that can't show 3D, or a room that fails to start, gets it as a page instead of a loading screen that never ends. Shared links show `app/opengraph-image.jpg`.

## Getting started

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Everything except the contact form works without any setup; the form needs the [environment variables](#environment-variables) below.

| Script          | What it does                    |
| --------------- | ------------------------------- |
| `npm run dev`   | Dev server with hot reload      |
| `npm run build` | Production build                |
| `npm start`     | Serves the production build     |
| `npm run lint`  | ESLint                          |

To judge smoothness, use the production build (`npm run build && npm start`). Dev mode is much slower for 3D.

## Environment variables

Create a `.env.local` file in the project root. `.gitignore` already excludes it, and it must never be committed or shared.

```bash
RESEND_API_KEY=re_xxxxxxxxxxxx                          # resend.com → API Keys ("Sending access" is enough)
MAIL_FROM="Umaid's portfolio <contact@umaidhamid.in>"   # any address on the domain verified in Resend
MAIL_TO=umaidhamid48@gmail.com                          # where visitors' messages arrive
```

| Variable         | Required             | If it's missing                                    |
| ---------------- | -------------------- | -------------------------------------------------- |
| `RESEND_API_KEY` | For the contact form | The form replies "Messages are switched off"       |
| `MAIL_FROM`      | No                   | `Umaid's portfolio <contact@umaidhamid.in>`        |
| `MAIL_TO`        | No                   | The email address in `lib/content.ts`              |

Reply-to is always the visitor's own address, so pressing Reply in your inbox answers them. The variables are read only on the server. None of them has the `NEXT_PUBLIC_` prefix, so they never reach the browser.

## Changing the content

| To change                                   | Edit                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| Name, role, intro line, links               | `PROFILE` in `lib/content.ts`                                                        |
| The About-me diary                          | `ABOUT` in `lib/content.ts`                                                          |
| The photo in the About diary                | `public/about/umaid.webp`, a 4:5 portrait                                            |
| Projects (up to 7 fit on the shelf)         | `PROJECTS` in `lib/content.ts`, plus a 1200×750 WebP screenshot in `public/projects/` |
| Skills (the TV and the panel)               | `SKILL_GROUPS` in `lib/content.ts`                                                   |
| What Umaid says, and the visitor's choices  | `lib/talk.ts`                                                                        |
| Arrival timing, scripted lines, camera path | `lib/story.ts`                                                                       |

Keep each project feature under about 44 characters so it fits on one line of the diary.

## Project structure

```
app/
  page.tsx, layout.tsx, globals.css
  opengraph-image.jpg     the picture shown when the link is shared
  api/contact/route.ts    contact form: validates the message and sends it through Resend
components/
  Experience.tsx          turns scroll into story progress; mounts the scene and the overlay
  Scene.tsx               3D canvas, camera rig and shots, post-processing, warm-up, quality tiers
  Overlay.tsx             the HTML layer: dialogue, choices, nav and panels
  scene/                  the 3D world: Hallway, Room, Desk, Lounge, Props, Details, Outside (beach),
                          Umaid (avatar), VisitorHand, Interactive (hover, click, pick up), kit (shared helpers)
  ui/                     Book (diaries), SkillsPanel, ContactCard, MessageForm, ChessCard, Stepper, MusicToast, Loading
  Profile.tsx             the portfolio as plain HTML: for search engines and screen readers, and devices without 3D
lib/
  content.ts              all the text: profile, about, projects, skills
  story.ts                arrival timeline, scripted lines and camera path
  talk.ts                 the conversation graph
  ui.ts                   shared state between the 3D scene and the HTML overlay
  sound.ts                sound design (Web Audio)
  voice.ts                the voiceover (Web Speech API): picks the voices, speaks each line, takes turns
public/                   models, textures, HDRI, beach video, project screenshots
avatar/model.glb          the original avatar export; the site loads its compressed copy, public/models/umaid.glb
```

## How it works

- **Scroll drives only the arrival.** Story progress runs from 0 to 0.5 over the page's height. It lives in a plain object (`live` in `lib/story.ts`) that is eased every frame, outside React. The 3D scene reads it without re-rendering. Each moment has a top speed (`PACE` in `lib/story.ts`), so a fast flick of the page still plays the story out naturally instead of fast-forwarding it.
- **After the arrival, a conversation graph takes over.** Each node in `lib/talk.ts` has a line, choices, a camera shot, a gesture and an optional panel.
- **Shared state** (lights, curtains, the open panel, the current node) lives in the small external store in `lib/ui.ts`. Components subscribe to just the values they need.
- **Performance** is tuned for laptops with integrated graphics:
  - While the door is shut the room isn't drawn, and the hallway isn't drawn once you're inside.
  - Static meshes are merged per material (`<Static>`).
  - Shaders and textures are warmed up behind the loading screen.
  - Shadows only update while something moves.
  - Integrated laptop GPUs start at a lower resolution, and quality drops further if the frame rate does.
  - Phones and tablets get their own lighter path: no effects pass, the GPU's own antialiasing, a CSS vignette, lighter shadows and a 360p beach video. Flagship phone GPUs start at 1.25× resolution, others at 1×.
  - The canvas is 100vh tall, so on phones it reaches behind the browser's bars and isn't resized each time they slide in or out while scrolling.
  - While a diary or card is open, the 3D scene stops drawing (the skills panel keeps it running for the wall TV).
  - Frosted glass (backdrop blur) is used only with a mouse: on phones, blurring the moving 3D view every frame costs too much.
  - Frames are drawn at the full rate while anything moves (scrolling, a camera glide, a drag or pinch, Umaid gesturing) or the visitor has just interacted, and at half rate while the picture is still, so phones stay cool instead of slowing themselves down. Phones that have dropped to the lowest quality settle at a steady 30 a second. The frame rate is judged on full-rate frames only.
  - The HTML overlay re-renders every frame only while a line is typing out.
- **The room reveal** is one continuous camera move along a smooth curve through its waypoints, easing in and out only at its ends.
  - A diary page turn changes nothing but CSS transforms frame to frame, so no page is re-rendered or repainted while it turns.
- **Loading:** nothing can move until the room is ready. Scrolling is locked from the first paint, taps are blocked until the loading screen has faded, and every visit starts at the door.
- **The contact form** (`app/api/contact/route.ts`) is protected in layers:
  - It only accepts posts from the site's own pages.
  - It takes JSON up to 8 KB.
  - Every field is validated.
  - A hidden field catches bots.
  - It allows 3 messages per visitor per 10 minutes and 20 per hour overall. These counts are kept in memory per server instance.
  - Emails are plain text and always go to `MAIL_TO`, so the form can't be used to mail anyone else.

## Deployment

The contact form needs a server, so the site runs as a **Node.js app**, not a static export. It's set up for Hostinger, where umaidhamid.in is hosted:

1. In hPanel, set the website up as a Node.js app and connect this project.
2. Build with `npm run build` and start with `npm start`, on Node.js 20.9 or newer.
3. Add `RESEND_API_KEY`, `MAIL_FROM` and `MAIL_TO` to the app's environment variables. `.env.local` isn't in git, so it won't be deployed from there.

Any other Node.js host, such as Vercel or a VPS, works the same way.

## Notes for developers

- Next.js 16 changes some APIs. The docs for the installed version are in `node_modules/next/dist/docs/`.
- `three` is pinned to 0.187 because `postprocessing` 6.39 supports only three below 0.188. Don't upgrade it on its own.
- Jump to any point of the arrival from the browser console with `__storyLive.target = __storyLive.current = 0.3`. `__ui.state` shows the current UI state.
- Keep new 3D props light: small objects shouldn't cast shadows. Anything clickable or animated needs `userData.noMerge` (`Interactive` sets it), so `<Static>` doesn't merge it.

## Credits

- **Avatar:** made with [MetaPerson Creator](https://metaperson.avatarsdk.com/) by Avatar SDK. The free export is licensed for **non-commercial use only**. The visitor's hand is cut from the same avatar.
- **3D models, textures and HDRI:** [Poly Haven](https://polyhaven.com/) (CC0), some downloaded through the Mint free-models library.
- **Beach video:** [Mixkit](https://mixkit.co/) free stock footage.
- **Fonts:** Geist and Caveat (SIL Open Font License).
- **Services:** live chess stats from the [Chess.com Published-Data API](https://www.chess.com/news/view/published-data-api); email through [Resend](https://resend.com/).

---

Made by **Umaid Hamid**, full-stack developer in Srinagar, Kashmir · [LinkedIn](https://www.linkedin.com/in/umaid-hamid72/) · [GitHub](https://github.com/umaidhamid) · umaidhamid48@gmail.com
