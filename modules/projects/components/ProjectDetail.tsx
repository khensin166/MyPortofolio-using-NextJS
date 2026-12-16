"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Maximize2, X } from "lucide-react";

import Tooltip from "@/common/components/elements/Tooltip";
import Image from "@/common/components/elements/Image";
import MDXComponent from "@/common/components/elements/MDXComponent";
import { ProjectItem } from "@/common/types/projects";
import { getStackItem } from "@/common/constants/stacks";
import {
  resolveSummaryAndBodyBlocks,
  splitLeadAndBody,
} from "@/common/utils/projectDescription";
import { reactToProject } from "@/services/portfolio";

import ProjectLink from "./ProjectLink";

const ALL_EMOJIS = ["✨", "🎇", "💘", "🔥", "🫨"];

const ProjectDetail = ({
  id,
  title,
  overview,
  imageSrc,
  tags,
  demoUrl,
  sourceUrl,
  description,
  features,
  type,
  category,
  content,
  reactions: initialReactions = {},
}: ProjectItem) => {
  const t = useTranslations("ProjectsPage");

  const [reactions, setReactions] = useState<Record<string, number>>(initialReactions);
  const [reacted, setReacted] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen]);

  const activeReactions = Object.entries(reactions).filter(([, count]) => count > 0);
  const { bodyBlocks } = resolveSummaryAndBodyBlocks(overview, description);

  const cats = Array.isArray(category) ? category : category ? [category] : [];
  const types = Array.isArray(type) ? type : type ? [type] : [];
  const badgeItems = [...cats, ...types];

  const handleReact = async (emoji: string) => {
    const wasReacted = reacted === emoji;
    setReacted(wasReacted ? null : emoji);
    setReactions((prev) => ({
      ...prev,
      [emoji]: wasReacted ? Math.max((prev[emoji] || 0) - 1, 0) : (prev[emoji] || 0) + 1,
    }));
    setShowPicker(false);

    try {
      await reactToProject(id, emoji);
    } catch {
      setReacted(reacted);
      setReactions(initialReactions);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Meta Bar: Tech Stack + External Links */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-medium text-foreground">
            {t("tech_stack")} :
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {tags?.map((stack: string, index: number) => {
              const stackData = getStackItem(stack);
              return (
                <Tooltip title={stack} key={index}>
                  {stackData?.icon ? (
                    <div
                      className={`flex items-center justify-center rounded-lg border border-border/60 bg-secondary/50 p-1.5 transition hover:scale-110 hover:border-primary/40 ${stackData.color}`}
                    >
                      {stackData.icon}
                    </div>
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      {stack}
                    </span>
                  )}
                </Tooltip>
              );
            })}
          </div>
        </div>

        <ProjectLink
          title={title}
          link_demo={demoUrl || ""}
          link_github={sourceUrl || ""}
        />
      </div>

      {/* Hero Banner / Architecture Diagram with Click-to-Zoom Lightbox */}
      {imageSrc && (
        <div className="group relative overflow-hidden rounded-xl border border-border bg-card/40">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            aria-label={`${t("zoom_hint")}: ${title}`}
            className="relative block w-full cursor-zoom-in text-left focus:outline-none"
          >
            <Image
              src={imageSrc}
              alt={title}
              width={1200}
              height={600}
              className="w-full object-cover transition duration-500 group-hover:scale-[1.015]"
            />
            <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-medium text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
              {t("zoom_hint")}
            </span>
          </button>
        </div>
      )}

      {/* Category & Platform Badges + Emoji Reactions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {badgeItems.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {badgeItems.map((item, i) => (
              <span
                key={i}
                className="whitespace-nowrap rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {activeReactions.map(([emoji, count]) => (
            <button
              key={emoji}
              onClick={() => handleReact(emoji)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-all hover:scale-105 active:scale-95 ${
                reacted === emoji
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-secondary text-foreground hover:bg-muted"
              }`}
            >
              <span>{emoji}</span>
              <span className="font-medium">{reactions[emoji] ?? count}</span>
            </button>
          ))}

          <div className="relative">
            <button
              onClick={() => setShowPicker((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground transition hover:border-foreground hover:text-foreground"
            >
              <span className="text-sm leading-none">+</span>
            </button>

            {showPicker && (
              <div className="absolute bottom-10 left-0 z-50 flex gap-1.5 rounded-2xl border border-border bg-card p-2 shadow-lg">
                {ALL_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleReact(emoji)}
                    className={`rounded-full p-1.5 text-xl transition-all hover:scale-125 ${
                      reacted === emoji ? "bg-primary/10" : "hover:bg-muted"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Structured Full Description / Architecture Deep Dive */}
      {bodyBlocks.length > 0 && (
        <section className="space-y-5 border-t border-dashed border-border pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {t("about_project")}
          </h2>

          <div className="space-y-4">
            {bodyBlocks.map((block, idx) => {
              if (block.type === "paragraph") {
                return (
                  <p
                    key={idx}
                    className="text-[15px] leading-7 text-neutral-700 dark:text-neutral-300"
                  >
                    {block.text}
                  </p>
                );
              }

              return (
                <ul key={idx} className="grid grid-cols-1 gap-3 pt-1">
                  {block.items.map((item, bIdx) => (
                    <li
                      key={bIdx}
                      className="flex items-start gap-3.5 rounded-xl border border-border/70 bg-card/50 p-4 transition-colors hover:border-primary/40"
                    >
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px] shadow-primary" />
                      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {item.lead && (
                          <strong className="font-semibold text-foreground">
                            {item.lead}:{" "}
                          </strong>
                        )}
                        {item.body}
                      </p>
                    </li>
                  ))}
                </ul>
              );
            })}
          </div>
        </section>
      )}

      {/* Key Features List */}
      {features && features.length > 0 && (
        <section className="space-y-5 border-t border-dashed border-border pt-8">
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
            <span className="text-2xl text-primary">✨</span> {t("key_features")}
          </h2>

          <ul className="grid grid-cols-1 gap-3">
            {features.map((feature, idx) => {
              const parsed = splitLeadAndBody(String(feature || ""));
              return (
                <li
                  key={idx}
                  className="flex items-start gap-3.5 rounded-xl border border-border/70 bg-card/50 p-4 transition-colors hover:border-primary/40"
                >
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px] shadow-primary" />
                  <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {parsed.lead && (
                      <strong className="font-semibold text-foreground">
                        {parsed.lead}:{" "}
                      </strong>
                    )}
                    {parsed.body}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Optional MDX Rich Content */}
      {content && (
        <section className="border-t border-dashed border-border pt-8">
          <MDXComponent>{content}</MDXComponent>
        </section>
      )}

      {/* Fullscreen Lightbox Modal for Architecture Diagrams & Banners */}
      {isLightboxOpen && imageSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close image preview"
            className="fixed right-5 top-5 z-50 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-w-[95vw] overflow-auto rounded-xl border border-white/15 bg-neutral-950 p-2 shadow-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={title}
              className="h-auto max-h-[88vh] w-auto max-w-full rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;
