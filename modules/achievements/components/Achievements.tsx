"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { AchievementItem } from "@/common/types/achievements";
import { fetcher } from "@/services/fetcher";

import EmptyState from "@/common/components/elements/EmptyState";
import AchievementCard from "./AchievementCard";
import AchievementSkeleton from "./AchievementSkeleton";
import FilterHeader from "./FilterHeader";

interface AchievementsProps {
  initialData?: AchievementItem[];
}

const Achievements = ({ initialData }: AchievementsProps) => {
  const t = useTranslations("AchievementsPage");
  const params = useSearchParams();

  const type = params.get("type");
  const category = params.get("category");
  const search = params.get("search");

  const hasInitialData = Array.isArray(initialData);

  // Hanya jalankan client SWR fallback bila tidak dikirim `initialData` dari Server Component
  const { data: swrData, isLoading: swrLoading, error } = useSWR<AchievementItem[]>(
    hasInitialData ? null : "/api/achievements",
    fetcher,
  );

  const sourceData = useMemo(
    () => (hasInitialData ? initialData : swrData || []),
    [hasInitialData, initialData, swrData],
  );

  const isLoading = !hasInitialData && swrLoading;

  const categories = useMemo(() => {
    const set = new Set<string>();
    sourceData.forEach((item) => {
      if (Array.isArray(item.categories)) {
        item.categories.forEach((c) => c && set.add(c));
      } else if (item.category) {
        set.add(item.category);
      }
    });
    return ["All", ...Array.from(set)];
  }, [sourceData]);

  const types = useMemo(() => {
    const set = new Set<string>();
    sourceData.forEach((item) => {
      if (Array.isArray(item.tags)) {
        item.tags.forEach((tag) => tag && set.add(tag));
      } else if (item.type) {
        set.add(item.type);
      }
    });
    return ["All", ...Array.from(set)];
  }, [sourceData]);

  const filteredAchievements: AchievementItem[] = useMemo(() => {
    const normalizedSearch = search?.trim().toLowerCase() || "";
    return sourceData
      .filter((item: AchievementItem) => {
        const matchesShow = item?.is_show;

        const matchesCategory =
          !category ||
          category === "All" ||
          item?.categories?.includes(category) ||
          item?.category === category;

        const matchesType =
          !type ||
          type === "All" ||
          item?.tags?.includes(type) ||
          item?.type === type;

        const matchesSearch =
          !normalizedSearch ||
          item?.name?.toLowerCase().includes(normalizedSearch) ||
          item?.issuing_organization?.toLowerCase().includes(normalizedSearch) ||
          item?.credential_id?.toLowerCase().includes(normalizedSearch);

        return matchesShow && matchesType && matchesCategory && matchesSearch;
      })
      .sort((a: AchievementItem, b: AchievementItem) => {
        const dateA = a.issue_date || "";
        const dateB = b.issue_date || "";
        return dateB.localeCompare(dateA);
      });
  }, [sourceData, category, type, search]);

  return (
    <section className="space-y-4">
      <FilterHeader
        categoryOptions={categories}
        typeOptions={types}
        totalData={filteredAchievements.length}
      />

      {isLoading && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <AchievementSkeleton key={i} />
          ))}
        </div>
      )}

      {error && <EmptyState message={t("error")} />}

      {!isLoading && !error && filteredAchievements.length === 0 && (
        <EmptyState message={t("no_data")} />
      )}

      {!isLoading && !error && filteredAchievements.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {filteredAchievements.map((item, index) => (
            <motion.div
              key={item.id ?? index}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.24) }}
            >
              <AchievementCard {...item} />
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
};

export default Achievements;
