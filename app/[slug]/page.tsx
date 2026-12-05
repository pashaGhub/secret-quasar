import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { PAGE_PROJECTS, getProject, projectHref, type Project } from "@/projects";
import StoryModePage from "@/components/projects/story-mode/page/StoryModePage";

// Project detail pages at /<slug>. Static export: every page is listed by generateStaticParams and
// any other slug is a 404 (dynamicParams = false).
export const dynamicParams = false;

// canonical / og:url resolve against metadataBase, which falls back to localhost when no site URL is
// set (see app/layout.tsx). Emit them only for a real site URL: a localhost canonical is worse than none.
const hasSiteUrl = Boolean(process.env.NEXT_PUBLIC_SITE_URL ?? process.env.CF_PAGES_URL);

/** slug → page component. A project gets a page by setting hasPage and adding its component here. */
const PAGES: Record<string, ComponentType<{ project: Project }>> = {
  "story-mode": StoryModePage,
};

export async function generateStaticParams() {
  return PAGE_PROJECTS.filter((p) => PAGES[p.slug]).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  const title = `${p.title} · Secret Quasar`;
  const url = projectHref(p);
  // metadata merges shallowly: openGraph / twitter replace the root ones, so restate them in full
  return {
    title,
    description: p.description,
    ...(hasSiteUrl ? { alternates: { canonical: url } } : {}),
    openGraph: {
      title,
      description: p.description,
      ...(hasSiteUrl ? { url } : {}),
      siteName: "Secret Quasar",
      type: "article",
      images: [{ url: p.poster.src, width: p.poster.width, height: p.poster.height, alt: p.poster.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: p.description,
      images: [p.poster.src],
    },
  };
}

export default async function ProjectPage(props: PageProps<"/[slug]">) {
  const { slug } = await props.params;
  const project = getProject(slug);
  const Page = project?.hasPage ? PAGES[project.slug] : undefined;
  if (!project || !Page) notFound();
  return <Page project={project} />;
}
