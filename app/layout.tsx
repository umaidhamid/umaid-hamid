import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// handwriting for the diary pages
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

const title = "Umaid Hamid · Full-stack developer";
const description =
  "Knock on Umaid's door and step into his 3D room: his story, projects, skills and a game of chess. Full-stack developer in Srinagar, Kashmir.";

// app/opengraph-image.jpg is the picture shown when the link is shared (LinkedIn, WhatsApp, X…)
export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: "Umaid Hamid" }],
  keywords: ["Umaid Hamid", "full-stack developer", "web developer", "Srinagar", "Kashmir", "React", "Next.js", "Node.js", "MongoDB", "3D portfolio"],
  openGraph: { title, description, type: "website", siteName: "Umaid Hamid", locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description },
};

// phone browsers tint their bars to match the loading screen
export const viewport: Viewport = { themeColor: "#0b0a09" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
