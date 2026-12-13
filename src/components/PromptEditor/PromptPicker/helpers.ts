import type { PromptData, PromptTag } from '@/store/api';

export const PROMPT_PICKER_VOLUME_OPTIONS = [
  50_000,
  20_000,
  10_000,
  5000,
  1000,
  500,
  100,
  0,
] as const;

export const MAX_SEARCH_RESULTS = 120;

const UNDERSCORE_EXCLUSIONS = new Set([
  '0_0',
  '(o)_(o)',
  '+_+',
  '+_-',
  '._.',
  '<o>_<o>',
  '<|>_<|>',
  '=_=',
  '>_<',
  '3_3',
  '6_9',
  '>_o',
  '@_@',
  '^_^',
  'o_o',
  'u_u',
  'x_x',
  '|_|',
  '||_||',
  ';_;',
  't_t',
  'q_q',
  'v_v',
  '-_-',
  '^_~',
]);

const DANBOORU_FALLBACK_COLORS: Record<number, readonly [dark: string, light: string]> = {
  [-1]: ['red', 'maroon'],
  0: ['lightblue', 'dodgerblue'],
  1: ['indianred', 'firebrick'],
  3: ['violet', 'darkorchid'],
  4: ['lightgreen', 'darkgreen'],
  5: ['orange', 'darkorange'],
};

const SCORE_TAG_RE = /^score_\d/i;

export function normalizePickerTag(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/,+$/u, '')
    .trim()
    .replaceAll(/\\([()[\]{}])/g, '$1')
    .trim()
    .toLowerCase();
  if (!cleaned) return '';
  if (UNDERSCORE_EXCLUSIONS.has(cleaned) || SCORE_TAG_RE.test(cleaned)) {
    return cleaned;
  }
  return cleaned.replaceAll('_', ' ');
}

export function formatTagForPrompt(name: string, escapeParentheses: boolean): string {
  const lowered = name.trim().toLowerCase();
  const spaced =
    UNDERSCORE_EXCLUSIONS.has(lowered) || SCORE_TAG_RE.test(lowered)
      ? name.trim()
      : name.trim().replaceAll('_', ' ');
  if (!escapeParentheses) return spaced;
  return spaced.replaceAll(/\\([()[\]])/g, '$1').replaceAll(/([()[\]])/g, String.raw`\$1`);
}

export function getFallbackCategoryColor(
  category: number | undefined,
  dark: boolean,
): string | undefined {
  if (category === undefined) return undefined;
  const entry = DANBOORU_FALLBACK_COLORS[category] ?? DANBOORU_FALLBACK_COLORS[0];
  return entry ? entry[dark ? 0 : 1] : undefined;
}

export function formatCompactCount(count?: number): string {
  if (!count || count <= 0) return '';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1000) return `${Math.round(count / 1000)}k`;
  return String(count);
}

export interface SearchableTagEntry {
  attrName: string;
  key: string;
  norm: string;
  objName: string;
  tag: PromptTag;
}

export function flattenPromptTags(data?: PromptData): {
  entries: SearchableTagEntry[];
  totalUnique: number;
} {
  if (!data) return { entries: [], totalUnique: 0 };
  const entries: SearchableTagEntry[] = [];
  const seen = new Set<string>();

  for (const obj of Object.values(data)) {
    for (const attr of Object.values(obj.children || {})) {
      for (const [key, tag] of Object.entries(attr.children || {})) {
        const norm = normalizePickerTag(tag.name);
        if (!norm || seen.has(norm)) continue;
        seen.add(norm);
        entries.push({
          attrName: attr.name,
          key,
          norm,
          objName: obj.name,
          tag,
        });
      }
    }
  }

  return { entries, totalUnique: seen.size };
}

export function searchPromptTags(
  entries: SearchableTagEntry[],
  rawQuery: string,
  limit = MAX_SEARCH_RESULTS,
): { items: SearchableTagEntry[]; total: number } {
  const query = normalizePickerTag(rawQuery);
  if (!query) return { items: [], total: 0 };

  const scored: { entry: SearchableTagEntry; rank: number }[] = [];
  for (const entry of entries) {
    let rank = -1;
    if (entry.norm === query) rank = 0;
    else if (entry.norm.startsWith(query)) rank = 1;
    else if (entry.norm.includes(` ${query}`)) rank = 2;
    else if (entry.norm.includes(query)) rank = 3;
    if (rank >= 0) scored.push({ entry, rank });
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const countDiff = (b.entry.tag.count ?? 0) - (a.entry.tag.count ?? 0);
    if (countDiff !== 0) return countDiff;
    return (b.entry.tag.core ? 1 : 0) - (a.entry.tag.core ? 1 : 0);
  });

  return {
    items: scored.slice(0, limit).map((s) => s.entry),
    total: scored.length,
  };
}
