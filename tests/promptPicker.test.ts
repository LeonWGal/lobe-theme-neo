import { describe, expect, it } from 'vitest';

import {
  flattenPromptTags,
  formatCompactCount,
  formatTagForPrompt,
  getFallbackCategoryColor,
  normalizePickerTag,
  searchPromptTags,
} from '@/components/PromptEditor/PromptPicker/helpers';
import type { PromptData } from '@/store/api';
import { DEFAULT_SETTING } from '@/store/initialState';
import { normalizeSetting } from '@/utils/settingValidation';

describe('PromptPicker helpers & TagComplete compatibility', () => {
  it('normalizes underscores, escaped parentheses, and commas while preserving kaomojis and score tags', () => {
    expect(normalizePickerTag('long_hair')).toBe('long hair');
    expect(normalizePickerTag('long hair,')).toBe('long hair');
    expect(normalizePickerTag(String.raw`star \(symbol\)`)).toBe('star (symbol)');
    expect(normalizePickerTag('0_0')).toBe('0_0');
    expect(normalizePickerTag('^_^')).toBe('^_^');
    expect(normalizePickerTag('score_9')).toBe('score_9');
    expect(normalizePickerTag('(long hair:1.2)')).not.toBe('long hair');
  });

  it('formats inserted tags with spaces and optional TagComplete parenthesis escaping', () => {
    expect(formatTagForPrompt('long_hair', true)).toBe('long hair');
    expect(formatTagForPrompt('star (symbol)', true)).toBe(String.raw`star \(symbol\)`);
    expect(formatTagForPrompt(String.raw`star \(symbol\)`, true)).toBe(String.raw`star \(symbol\)`);
    expect(formatTagForPrompt('star (symbol)', false)).toBe('star (symbol)');
    expect(formatTagForPrompt('score_9', true)).toBe('score_9');
    expect(formatTagForPrompt('^_^', true)).toBe('^_^');
  });

  it('flattens deduplicated tags and ranks search results by match quality then frequency', () => {
    const data: PromptData = {
      hair: {
        children: {
          dup: {
            children: {
              'long hair': { c: 0, count: 6_142_162, name: 'long hair' },
            },
            name: 'Duplicate',
          },
          styles: {
            children: {
              'long hair': { c: 0, count: 6_142_162, name: 'long hair' },
              ponytail: { c: 0, count: 955_788, name: 'ponytail' },
              'very long hair': { c: 0, count: 1_399_555, name: 'very long hair' },
            },
            name: 'Hair Styles',
          },
        },
        name: 'Hair',
      },
      meta: {
        children: {
          q: {
            children: {
              hair: { c: 0, count: 500, name: 'hair' },
            },
            name: 'Quality',
          },
        },
        name: 'Quality',
      },
    };

    const { entries, totalUnique } = flattenPromptTags(data);
    expect(totalUnique).toBe(4);

    const { items, total } = searchPromptTags(entries, 'hair');
    expect(total).toBe(3);
    expect(items.map((x) => x.tag.name)).toEqual(['hair', 'long hair', 'very long hair']);
  });

  it('formats compact counts and category fallback colors cleanly', () => {
    expect(formatCompactCount(6_142_162)).toBe('6.1M');
    expect(formatCompactCount(12_400)).toBe('12k');
    expect(formatCompactCount(450)).toBe('450');
    expect(formatCompactCount(0)).toBe('');
    expect(getFallbackCategoryColor(5, true)).toBe('orange');
    expect(getFallbackCategoryColor(5, false)).toBe('darkorange');
  });

  it('validates configurable PromptPicker settings cleanly', () => {
    const parsed = normalizeSetting({
      promptPickerMaxPerGroup: 250,
      promptPickerMinPosts: 5000,
      promptPickerNsfw: false,
      promptPickerSource: 'both',
    });
    expect(parsed.promptPickerSource).toBe('both');
    expect(parsed.promptPickerMinPosts).toBe(5000);
    expect(parsed.promptPickerMaxPerGroup).toBe(250);
    expect(parsed.promptPickerNsfw).toBe(false);

    const invalid = normalizeSetting({
      promptPickerMaxPerGroup: -10,
      promptPickerMinPosts: 999_999,
      promptPickerSource: 'invalid_booru',
    });
    expect(invalid.promptPickerSource).toBe(DEFAULT_SETTING.promptPickerSource);
    expect(invalid.promptPickerMinPosts).toBe(DEFAULT_SETTING.promptPickerMinPosts);
    expect(invalid.promptPickerMaxPerGroup).toBe(DEFAULT_SETTING.promptPickerMaxPerGroup);
  });
});
