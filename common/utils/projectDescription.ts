export interface BulletPointItem {
  lead?: string;
  body: string;
}

export type DescriptionBlock =
  | { type: "paragraph"; text: string }
  | { type: "bullets"; items: BulletPointItem[] };

const BULLET_LINE_REGEX = /^(?:[•●▪▸►\-*]|(?:\d+\.))\s+(.+)$/;

/**
 * Memisahkan `Judul Poin: Penjelasan...` menjadi `{ lead, body }`
 * agar bagian sebelum `:` otomatis ditebalkan dan jauh lebih mudah dipindai mata.
 */
export function splitLeadAndBody(rawItem: string): BulletPointItem {
  const cleaned = rawItem.trim();
  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 1 && colonIdx <= 85) {
    const candidateLead = cleaned.slice(0, colonIdx).trim();
    const candidateBody = cleaned.slice(colonIdx + 1).trim();
    // Hindari memecah URL seperti https://...
    if (
      candidateBody.length > 0 &&
      !/^https?$/i.test(candidateLead) &&
      !candidateLead.includes("//")
    ) {
      return { lead: candidateLead, body: candidateBody };
    }
  }
  return { body: cleaned };
}

function normalizeDescriptionInput(description?: string | string[] | null): string {
  if (!description) return "";
  const joined = Array.isArray(description) ? description.join("\n\n") : String(description);
  // Jika ada bullet `• ` yang menempel sebaris setelah titik/titik-dua, pecah ke baris baru
  return joined
    .replace(/\r\n/g, "\n")
    .replace(/([.:;!?])\s*•\s+/g, "$1\n• ")
    .trim();
}

/**
 * Mengubah teks Full Description menjadi blok paragraf & daftar bullet terstruktur.
 */
export function parseProjectDescription(
  description?: string | string[] | null
): DescriptionBlock[] {
  const normalized = normalizeDescriptionInput(description);
  if (!normalized) return [];

  const rawLines = normalized.split("\n");
  const blocks: DescriptionBlock[] = [];
  let pendingBullets: BulletPointItem[] = [];

  const flushBullets = () => {
    if (pendingBullets.length > 0) {
      blocks.push({ type: "bullets", items: pendingBullets });
      pendingBullets = [];
    }
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      continue;
    }

    const bulletMatch = line.match(BULLET_LINE_REGEX);
    if (bulletMatch) {
      pendingBullets.push(splitLeadAndBody(bulletMatch[1]));
    } else {
      flushBullets();
      blocks.push({ type: "paragraph", text: line });
    }
  }

  flushBullets();
  return blocks;
}

function compactText(val?: string | string[] | null): string {
  return normalizeDescriptionInput(val).replace(/\s+/g, " ").toLowerCase();
}

/**
 * Menentukan teks ringkasan singkat untuk subtitle atas (`PageHeading`)
 * sekaligus apakah section Deep Dive (`Full Description`) perlu ditampilkan di bawah banner
 * (mencegah teks kembar jika Overview == Full Description).
 */
export function resolveSummaryAndBodyBlocks(
  overview?: string | null,
  description?: string | string[] | null
): {
  headerSummary: string;
  bodyBlocks: DescriptionBlock[];
} {
  const trimmedOverview = (overview || "").trim();
  const allBlocks = parseProjectDescription(description);

  if (trimmedOverview) {
    const isDuplicate = compactText(trimmedOverview) === compactText(description);
    return {
      headerSummary: trimmedOverview,
      bodyBlocks: isDuplicate ? [] : allBlocks,
    };
  }

  // Fallback jika project lama belum mengisi `overview`: ambil paragraf pertama untuk header,
  // sisanya (jika masih ada) ditampilkan di section Deep Dive bawah.
  if (allBlocks.length > 0 && allBlocks[0].type === "paragraph") {
    return {
      headerSummary: allBlocks[0].text,
      bodyBlocks: allBlocks.slice(1),
    };
  }

  return {
    headerSummary: "",
    bodyBlocks: allBlocks,
  };
}
