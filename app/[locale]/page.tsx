import { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

export const revalidate = 300;

import Container from "@/common/components/elements/Container";
import Home from "@/modules/home";
import VisitorAnalytics from "@/modules/home/components/VisitorAnalytics";
import { METADATA } from "@/common/constants/metadata";
import { getSkills, getProfile, getAnalytics } from "@/services/portfolio";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HomePage" });

  return {
    title: `${METADATA.creator} | Portfolio`,
    description: t("resume.paragraph_1"),
    alternates: {
      canonical: `${process.env.DOMAIN}/${locale}`,
    },
    openGraph: {
      title: `${METADATA.creator} | Personal Website`,
      description: t("resume.paragraph_1"),
      url: `${process.env.DOMAIN}/${locale}`,
      siteName: METADATA.openGraph.siteName,
      locale: locale === "id" ? "id_ID" : "en_US",
      images: [
        {
          url: METADATA.openGraph.image,
          width: 1200,
          height: 630,
          alt: METADATA.creator,
        },
      ],
      type: "website",
    },
  };
}

async function AsyncVisitorAnalytics() {
  const analytics = await getAnalytics();
  return <VisitorAnalytics data={analytics} />;
}

const HomePage = async ({ params }: HomePageProps) => {
  const { locale } = await params;
  setRequestLocale(locale);

  // Fetch critical above-the-fold data in parallel (cached via Next.js ISR tags)
  const [skills, profile] = await Promise.all([
    getSkills(locale),
    getProfile(locale),
  ]);

  return (
    <Container data-aos="fade-up">
      <Home
        skills={skills || []}
        resumeUrl={profile?.resumeUrl}
        heroDescription={profile?.heroDescription}
        location={profile?.location}
        analyticsSlot={
          <Suspense
            fallback={
              <div className="h-56 w-full animate-pulse rounded-xl border border-border bg-secondary/40" />
            }
          >
            <AsyncVisitorAnalytics />
          </Suspense>
        }
      />
    </Container>
  );
};

export default HomePage;
