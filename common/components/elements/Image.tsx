"use client";

import clsx from "clsx";
import NextImage, { ImageProps as NextImageProps } from "next/image";
import { useState } from "react";

interface ImageProps extends NextImageProps {
  rounded?: string;
}

/**
 * Menyisipkan transformasi CDN Cloudinary (`f_auto,q_auto,c_limit,w_<targetWidth>`)
 * secara otomatis sehingga gambar PNG/JPG berukuran besar dikirim sebagai WebP/AVIF ringan
 * langsung dari Edge Cloudinary tanpa memakan kuota Vercel Image Optimization.
 */
export function optimizeCloudinaryUrl(src: string, requestedWidth?: number | `${number}`): string {
  if (!src || !src.includes("res.cloudinary.com") || !src.includes("/image/upload/")) {
    return src;
  }

  const marker = "/image/upload/";
  const idx = src.indexOf(marker);
  if (idx === -1) return src;

  const afterMarker = src.slice(idx + marker.length);
  // Jangan gandakan transformasi bila sudah memiliki f_auto / q_auto / w_
  const firstSegment = afterMarker.split("/")[0] || "";
  if (
    firstSegment.includes("f_auto") ||
    firstSegment.includes("q_auto") ||
    /(?:^|,)w_\d+/.test(firstSegment)
  ) {
    return src;
  }

  const parsedWidth = Number(requestedWidth);
  // Gunakan 2x resolusi layar retina dengan batas wajar 1600px
  const targetWidth =
    Number.isFinite(parsedWidth) && parsedWidth > 0
      ? Math.min(Math.max(Math.round(parsedWidth * 2), 160), 1600)
      : 1200;

  const transform = `f_auto,q_auto,c_limit,w_${targetWidth}`;
  return `${src.slice(0, idx + marker.length)}${transform}/${afterMarker}`;
}

const Image = (props: ImageProps) => {
  const { alt, src, className, rounded, unoptimized, ...rest } = props;
  const [isLoading, setLoading] = useState(true);

  const resolvedSrc =
    typeof src === "string" ? optimizeCloudinaryUrl(src, rest.width) : src;

  // Aset lokal (/images/...) dioptimasi oleh Next.js; URL eksternal (Cloudinary sudah f_auto,q_auto)
  // di-serve langsung dari CDN sumber agar cepat & hemat kuota Vercel Image.
  const isLocalStringSrc = typeof resolvedSrc === "string" && resolvedSrc.startsWith("/");
  const shouldUnoptimize =
    unoptimized !== undefined ? unoptimized : !isLocalStringSrc;

  return (
    <div
      className={clsx(
        "relative overflow-hidden",
        isLoading ? "animate-pulse bg-neutral-200 dark:bg-neutral-800" : "",
        rounded,
      )}
    >
      <NextImage
        className={clsx(
          "duration-300 ease-out",
          isLoading ? "scale-[1.01] blur-sm" : "scale-100 blur-0",
          rounded,
          className,
        )}
        src={resolvedSrc}
        alt={alt}
        loading={rest.priority ? undefined : "lazy"}
        quality={75}
        unoptimized={shouldUnoptimize}
        referrerPolicy="no-referrer"
        onLoad={() => setLoading(false)}
        onError={() => setLoading(false)}
        {...rest}
      />
    </div>
  );
};

export default Image;
