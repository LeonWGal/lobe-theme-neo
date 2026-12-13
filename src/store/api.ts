import type { SelectProps } from 'antd';
import semver from 'semver';

import defualtLocaleOptions from '@/../locales/options.json';
import { version } from '@/../package.json';
import { GITHUB_REPO_URL } from '@/const/url';

import type { WebuiSetting } from './initialState';

export const DEFAULT_VERSION: string = version;
export const DEFAULT_LOCALE_OPTIONS: SelectProps['options'] = defualtLocaleOptions;
const requestJson = async (url: string, init?: RequestInit): Promise<unknown> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
};
export const getSetting = async (): Promise<WebuiSetting | undefined> => {
  try {
    const data = (await requestJson('/lobe/config')) as WebuiSetting & {
      empty?: boolean;
      setting?: WebuiSetting;
    };
    if (!data || data.empty) return undefined;
    // Support export-wrapper shape if someone dropped it into the root file
    if (data.setting && typeof data.setting === 'object') {
      return data.setting;
    }
    return data;
  } catch {
    return undefined;
  }
};

export const postSetting = async (setting: WebuiSetting): Promise<boolean> => {
  try {
    await requestJson('/lobe/config', {
      body: JSON.stringify(setting),
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
    });
    return true;
  } catch (error) {
    console.warn('🤯 [setting] Failed to save lobe config:', error);
    return false;
  }
};

export const getVersion = async (): Promise<string> => {
  try {
    const data = (await requestJson('/lobe/package')) as any;
    if (!data || data.empty || !data.version) return DEFAULT_VERSION;
    return data.version;
  } catch {
    return DEFAULT_VERSION;
  }
};

export interface PromptTag {
  c?: number;
  core?: boolean;
  count?: number;
  langName?: string;
  name: string;
}

export interface PromptData {
  [key: string]: {
    children: {
      [key: string]: {
        children: {
          [key: string]: PromptTag;
        };
        langName?: string;
        name: string;
      };
    };
    langName?: string;
    name: string;
  };
}

export interface PromptPickerQuery {
  maxPerGroup?: number;
  minPosts?: number;
  nsfw?: boolean;
  source?: 'danbooru' | 'gelbooru' | 'both';
}

export const getPrompt = async (query?: PromptPickerQuery): Promise<PromptData> => {
  if (!query) return (await requestJson('/lobe/prompt')) as PromptData;
  const search = new URLSearchParams();
  if (query.source) search.set('source', query.source);
  if (typeof query.minPosts === 'number') search.set('min_posts', String(query.minPosts));
  if (typeof query.maxPerGroup === 'number') search.set('max_per_group', String(query.maxPerGroup));
  if (typeof query.nsfw === 'boolean') search.set('nsfw', String(query.nsfw));
  const qs = search.toString();
  return (await requestJson(qs ? `/lobe/prompt?${qs}` : '/lobe/prompt')) as PromptData;
};

export const getLocaleOptions = async (): Promise<SelectProps['options']> => {
  try {
    const data = (await requestJson('/lobe/locales/options')) as SelectProps['options'];
    if (!data || data?.length === 0) return DEFAULT_LOCALE_OPTIONS;
    return data;
  } catch {
    return DEFAULT_LOCALE_OPTIONS;
  }
};

export const getLatestVersion = async (): Promise<string> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_URL.replace(
        'https://github.com/',
        '',
      )}/releases/latest`,
      { signal: controller.signal },
    );
    if (!res.ok) return DEFAULT_VERSION;
    const data = (await res.json()) as any;
    if (!data || !data.tag_name) return DEFAULT_VERSION;
    return semver.clean(data.tag_name as string) || DEFAULT_VERSION;
  } finally {
    clearTimeout(timeout);
  }
};
