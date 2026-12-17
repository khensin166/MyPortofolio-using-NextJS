import { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

export const revalidate = 300;

import Container from "@/common/components/elements/Container";
import PageHeading from "@/common/components/elements/PageHeading";
import Achievements from "@/modules/achievements";
import { METADATA } from "@/common/constants/metadata";
import { getAchievementsData } from "@/services/achievements";

interface AchievementsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: AchievementsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "AchievementsPage" });

  return {
    title: `${t("title")} ${METADATA.exTitle}`,
    description: t("description"),
    keywords: "software engineer achievements, certificates, kenan bukit",
    alternates: {
      canonical: `${process.env.DOMAIN}/${locale}/achievements`,
    },
  };
}

const AchievementsPage = async ({ params }: AchievementsPageProps) => {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, initialData] = await Promise.all([
    getTranslations({ locale, namespace: "AchievementsPage" }),
    getAchievementsData(),
  ]);

  return (
    <Container data-aos="fade-up">
      <PageHeading title={t("title")} description={t("description")} />
      <Suspense fallback={null}>
        <Achievements initialData={initialData} />
      </Suspense>
    </Container>
  );
};

export default AchievementsPage;
