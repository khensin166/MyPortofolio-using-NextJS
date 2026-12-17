import { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

export const revalidate = 300;

import BackButton from "@/common/components/elements/BackButton";
import Container from "@/common/components/elements/Container";
import PageHeading from "@/common/components/elements/PageHeading";
import ProjectDetail from "@/modules/projects/components/ProjectDetail";
import { ProjectItem } from "@/common/types/projects";
import { METADATA } from "@/common/constants/metadata";
import { loadMdxFiles } from "@/common/libs/mdx";
import { resolveSummaryAndBodyBlocks } from "@/common/utils/projectDescription";
import { matchProjectBySlug, toProjectSlug } from "@/common/utils/slug";
import { getProjects } from "@/services/portfolio";

interface ProjectDetailPageProps {
  params: Promise<{
    slug: string;
    locale: string;
  }>;
}

const getProjectDetail = async (slug: string, locale: string): Promise<ProjectItem | null> => {
  const projects = await getProjects(locale);
  if (!projects || projects.length === 0) return null;

  const project = matchProjectBySlug<ProjectItem>(projects, slug);

  if (!project) return null;

  const canonicalSlug = toProjectSlug(project.title);
  const contents = loadMdxFiles();
  const content = contents.find(
    (item) => item.slug === canonicalSlug || item.slug === slug
  );
  const response = { ...project, content: content?.content };
  return JSON.parse(JSON.stringify(response));
};

export const generateMetadata = async ({
  params,
}: ProjectDetailPageProps): Promise<Metadata> => {
  const { slug, locale } = await params;
  const project = await getProjectDetail(slug, locale);

  if (!project) return { title: "Project Not Found" };

  const canonicalSlug = toProjectSlug(project.title);

  return {
    title: `${project.title} ${METADATA.exTitle}`,
    description: project.overview || (Array.isArray(project.description) ? project.description[0] : (project.description || "")),
    openGraph: {
      images: project.imageSrc, // Use imageSrc for the API
      url: `${METADATA.openGraph.url}/${canonicalSlug}`,
      siteName: METADATA.openGraph.siteName,
      locale: locale === "id" ? "id_ID" : "en_US",
      type: "article",
      authors: [METADATA.creator],
    },
    keywords: project.title,
    alternates: {
      canonical: `${process.env.DOMAIN}/${locale}/projects/${canonicalSlug}`,
    },
  };
};

const ProjectDetailPage = async ({ params }: ProjectDetailPageProps) => {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const data = await getProjectDetail(slug, locale);

  if (!data) notFound();

  const { headerSummary } = resolveSummaryAndBodyBlocks(
    data.overview,
    data.description
  );

  return (
    <Container data-aos="fade-up">
      <BackButton url="/projects" />
      <PageHeading title={data.title} description={headerSummary} />
      <ProjectDetail {...data} />
    </Container>
  );
};

export default ProjectDetailPage;
