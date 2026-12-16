/**
 * Menghasilkan URL slug yang bersih & URL-safe dari judul project.
 * Contoh:
 * - "Hybrid Real-Time TPS ETL & Observability Platform (Core Card Management System)"
 *   -> "hybrid-real-time-tps-etl-observability-platform-core-card-management-system"
 * - "Redesign Del.ac.id" -> "redesign-del-ac-id"
 */
export function toProjectSlug(title: string): string {
  return String(title || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Format slug legacy (sebelum sanitasi) untuk backward compatibility link lama.
 */
export function toLegacyProjectSlug(title: string): string {
  return String(title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function safeDecodeSlug(rawSlug: string): string {
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

/**
 * Mencocokkan project dari daftar berdasarkan slug di URL:
 * 1. Decode URL terlebih dahulu (mengatasi %26, %28, %29, %20, dsb.)
 * 2. Cocokkan dengan slug bersih (`toProjectSlug`)
 * 3. Fallback ke format slug legacy (`toLegacyProjectSlug`) & bentuk ternormalisasinya
 *    agar link lama (mis. `redesign-del.ac.id` atau judul bersimbol) tetap bisa dibuka.
 */
export function matchProjectBySlug<T extends { title: string }>(
  projects: T[],
  rawSlug: string
): T | undefined {
  if (!rawSlug || !Array.isArray(projects) || projects.length === 0) {
    return undefined;
  }

  const decoded = safeDecodeSlug(rawSlug).trim().toLowerCase();
  const normalizedTarget = toProjectSlug(decoded);

  return (
    projects.find((p) => toProjectSlug(p.title) === decoded) ||
    projects.find((p) => toProjectSlug(p.title) === normalizedTarget) ||
    projects.find((p) => toLegacyProjectSlug(p.title) === decoded)
  );
}
