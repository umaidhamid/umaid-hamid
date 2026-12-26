import Experience from "@/components/Experience";
import Profile from "@/components/Profile";
import { PROFILE } from "@/lib/content";

// who this site is about, for search engines (schema.org Person)
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PROFILE.name,
  jobTitle: `${PROFILE.role[0].toUpperCase()}${PROFILE.role.slice(1)} developer`,
  worksFor: { "@type": "Organization", name: PROFILE.company },
  address: { "@type": "PostalAddress", addressLocality: "Srinagar", addressRegion: "Jammu and Kashmir", addressCountry: "IN" },
  email: `mailto:${PROFILE.links.email}`,
  sameAs: [PROFILE.links.github, PROFILE.links.linkedin],
};

export default function Home() {
  return (
    <>
      <Experience />
      <Profile />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
    </>
  );
}
