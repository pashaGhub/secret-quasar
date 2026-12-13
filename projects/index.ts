// The single list of portfolio projects. The home sections, the project pages (app/[slug]) and their
// metadata all read from here, so adding a project (or a page for one) is one new entry.
// Pages live at the top level: /<slug>. Assets stay under /projects/<slug>/.

export type Project = {
  /** URL segment of the detail page (/<slug>) and the asset folder name. */
  slug: string;
  /** id of the project's section on the home page (the page links back to /#<sectionId>). */
  sectionId: string;
  title: string;
  tagline: string;
  /** One or two sentences: page meta description and social cards. */
  description: string;
  links: { repo?: string; site?: string };
  poster: { src: string; width: number; height: number; alt: string };
  /** `poster` is the upload's own YouTube thumbnail, saved locally so nothing loads from YouTube before play. */
  video?: { youtubeId: string; title: string; poster: { src: string; width: number; height: number } };
  /** Has a detail page at /<slug>. */
  hasPage: boolean;
};

/** Slugs that would collide with existing paths. A project page must never use one. */
const RESERVED_SLUGS = new Set(["lab", "projects", "quasar", "_next"]);

export const PROJECTS: readonly Project[] = [
  {
    slug: "story-mode",
    sectionId: "story-mode",
    title: "Story Mode",
    tagline: "Experience OSRS like never before",
    description:
      "Story Mode turns Old School RuneScape quests into voiced stories, using the Natural Speech plugin for RuneLite and ElevenLabs voices.",
    links: {
      repo: "https://github.com/phyce/rl-natural-speech",
      site: "https://phyce.dev/",
    },
    // the home section (StoryModeScene.tsx) still has its own POSTER constant for this file
    poster: {
      src: "/projects/story-mode/poster.jpg",
      width: 1552,
      height: 1230,
      alt: "Story Mode: the Wise Old Man reads from a glowing tome",
    },
    // `title` matches the YouTube upload's title (it is the caption, the play button's label and
    // the iframe title); keep them in step when the video changes.
    video: {
      youtubeId: "rWru5VSaTCw",
      title: "OSRS, but every NPC talks | Story Mode (Natural Speech + ElevenLabs)",
      // i.ytimg.com/vi/<id>/maxresdefault.jpg; replace it together with `youtubeId`
      poster: { src: "/projects/story-mode/video-poster.jpg", width: 1280, height: 720 },
    },
    hasPage: true,
  },
  {
    // AsbCopy.tsx (SITE_HREF, tagline) and AsbScene.tsx (POSTER) are still the live source for the
    // home section; keep them in step with this entry until they read from it.
    slug: "awkward-silence-button",
    sectionId: "awkward-silence-button",
    title: "Awkward Silence Button",
    tagline: "Break the silence and let the conversation flow",
    description: "Press the big red button, get a random icebreaker question, and break the silence.",
    links: { site: "https://awkwardsilencebutton.com" },
    poster: {
      src: "/projects/awkward-silence-button/poster.jpg",
      width: 1560,
      height: 1200,
      alt: "Awkward Silence Button: the big red button",
    },
    hasPage: false,
  },
];

for (const p of PROJECTS) {
  if (RESERVED_SLUGS.has(p.slug)) throw new Error(`projects/index.ts: "${p.slug}" is a reserved slug`);
}

export const PAGE_PROJECTS: readonly Project[] = PROJECTS.filter((p) => p.hasPage);

export function getProject(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

/** Like getProject, for code that knows the slug exists (throws at build time if it does not). */
export function requireProject(slug: string): Project {
  const p = getProject(slug);
  if (!p) throw new Error(`projects/index.ts: no project "${slug}"`);
  return p;
}

export function projectHref(p: Project): string {
  return "/" + p.slug;
}
