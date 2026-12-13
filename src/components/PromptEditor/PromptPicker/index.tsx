import { Alert, Button, Input, Segmented, Select, Skeleton, Tag } from 'antd';
import { useThemeMode } from 'antd-style';
import { consola } from 'consola';
import isEqual from 'fast-deep-equal';
import { Search } from 'lucide-react';
import { type CSSProperties, memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flexbox } from 'react-layout-kit';
import useSWR from 'swr';

import { useExternalTextareaObserver } from '@/hooks/useExternalTextareaObserver';
import { selectors, useAppStore } from '@/store';
import { type PromptTag, getPrompt } from '@/store/api';
import { getPromptTextarea, setPromptValue } from '@/utils/promptInput';
import { getCachedTagColor, useTagColors } from '@/utils/tagColors';

import { TagItem } from '../TagList';
import { formatPrompt } from '../utils';
import {
  PROMPT_PICKER_VOLUME_OPTIONS,
  flattenPromptTags,
  formatCompactCount,
  formatTagForPrompt,
  getFallbackCategoryColor,
  normalizePickerTag,
  searchPromptTags,
} from './helpers';

type PromptTarget = 'positive' | 'negative';

const PromptPicker = memo<{ tab?: string }>(({ tab }) => {
  const setting = useAppStore(selectors.currentSetting, isEqual);
  const onSetSetting = useAppStore((s) => s.onSetSetting);
  const i18n = setting.i18n;
  const { isDarkMode } = useThemeMode();
  const { t } = useTranslation();
  const storeTab = useAppStore((state) => state.currentTab);
  const currentTab = tab ?? storeTab;

  const source = setting.promptPickerSource ?? 'danbooru';
  const minPosts = setting.promptPickerMinPosts ?? 10_000;
  const maxPerGroup = setting.promptPickerMaxPerGroup ?? 150;
  const nsfw = setting.promptPickerNsfw ?? true;

  const { data, error, isLoading, mutate } = useSWR(
    ['prompt', source, minPosts, maxPerGroup, nsfw],
    () => getPrompt({ maxPerGroup, minPosts, nsfw, source }),
    { keepPreviousData: true },
  );

  const [target, setTarget] = useState<PromptTarget>('positive');
  const [searchQuery, setSearchQuery] = useState('');
  const [tags, setTags] = useState<TagItem[]>([]);
  const [activeObject, setActiveObject] = useState<string>();
  const [activeAttribute, setActiveAttribute] = useState<string>();

  const isNegative = target === 'negative';
  const tabId = currentTab.replace(/^tab_/, '');
  const posValue = useExternalTextareaObserver(`#${tabId}_prompt textarea`);
  const negValue = useExternalTextareaObserver(`#${tabId}_neg_prompt textarea`);
  const value = isNegative ? negValue : posValue;

  useEffect(() => {
    setTags(formatPrompt(value));
  }, [value, currentTab, isNegative]);

  const isCN = i18n === 'zh_CN' || i18n === 'zh_HK';

  const getValue = useCallback(() => {
    try {
      const textarea = getPromptTextarea(currentTab, isNegative);
      if (textarea) {
        const parsed = formatPrompt(textarea.value);
        setTags(parsed);
        return parsed;
      }
      return [];
    } catch (error) {
      consola.error('🤯 [prompt]', error);
      return [];
    }
  }, [currentTab, isNegative]);

  const setValue = useCallback(
    (currentTags: TagItem[]) => {
      try {
        const nextText = currentTags.map((item) => item.text).join(', ');
        const textarea = getPromptTextarea(currentTab, isNegative);
        if (textarea) {
          setPromptValue(textarea, nextText);
        }
      } catch (error) {
        consola.error('🤯 [prompt]', error);
      }
    },
    [currentTab, isNegative],
  );

  const handleTagUpdate = useCallback(
    (tag: TagItem) => {
      const normalizedTarget = normalizePickerTag(tag.text);
      let currentTags = getValue() || [];
      const hasTag = currentTags.some(
        (item) => normalizePickerTag(item.text) === normalizedTarget || item.id === tag.id,
      );
      if (hasTag) {
        currentTags = currentTags.filter(
          (item) => normalizePickerTag(item.text) !== normalizedTarget && item.id !== tag.id,
        );
      } else {
        const insertedText = formatTagForPrompt(tag.text, setting.autocompleteEscapeParentheses);
        currentTags = [...currentTags, { ...tag, text: insertedText }].filter(Boolean);
      }

      setTags(currentTags);
      setValue(currentTags);
    },
    [getValue, setValue, setting.autocompleteEscapeParentheses],
  );

  useEffect(() => {
    getValue();
    if (!data) return;
    const objectKeys = Object.keys(data);
    if (!objectKeys.length) return;
    const resolvedObj = activeObject && data[activeObject] ? activeObject : objectKeys[0];
    if (resolvedObj !== activeObject) {
      setActiveObject(resolvedObj);
    }
    const attrKeys = Object.keys(data[resolvedObj]?.children || {});
    if (!attrKeys.length) return;
    if (!activeAttribute || !data[resolvedObj]?.children?.[activeAttribute]) {
      setActiveAttribute(attrKeys[0]);
    }
  }, [data, activeObject, activeAttribute, getValue]);

  const activeSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of tags) {
      const norm = normalizePickerTag(item.text);
      if (norm) set.add(norm);
    }
    return set;
  }, [tags]);

  const { entries: flattenedTags, totalUnique } = useMemo(() => flattenPromptTags(data), [data]);

  const searchResult = useMemo(
    () => searchPromptTags(flattenedTags, searchQuery),
    [flattenedTags, searchQuery],
  );

  const activeTagsMap = useMemo(() => {
    if (!data || !activeObject || !activeAttribute) return undefined;
    return data[activeObject]?.children?.[activeAttribute]?.children;
  }, [data, activeObject, activeAttribute]);

  const visibleButtons = useMemo(() => {
    if (searchQuery.trim()) {
      return searchResult.items.map((item) => ({
        context: `${item.objName} › ${item.attrName}`,
        key: `${item.objName}:${item.attrName}:${item.key}`,
        tag: item.tag,
      }));
    }
    if (!activeTagsMap) return [];
    return Object.entries(activeTagsMap).map(([key, tag]) => ({
      context: undefined as string | undefined,
      key,
      tag,
    }));
  }, [searchQuery, searchResult.items, activeTagsMap]);

  const visibleTagNames = useMemo(
    () => (setting.highlightTagColors ? visibleButtons.map((b) => b.tag.name) : []),
    [setting.highlightTagColors, visibleButtons],
  );

  const colorVersion = useTagColors(visibleTagNames, isDarkMode);

  const volumeOptions = useMemo(() => {
    const opts = PROMPT_PICKER_VOLUME_OPTIONS.map((val) => ({
      label:
        val === 0
          ? t('prompt.volumeAll', { defaultValue: 'All' })
          : val >= 1000
            ? `${Math.round(val / 1000)}k+`
            : `${val}+`,
      value: val,
    }));
    if (!PROMPT_PICKER_VOLUME_OPTIONS.includes(minPosts as (typeof PROMPT_PICKER_VOLUME_OPTIONS)[number])) {
      opts.unshift({
        label: t('prompt.volumeCustom', { count: minPosts, defaultValue: `${minPosts}+` }),
        value: minPosts as unknown as (typeof PROMPT_PICKER_VOLUME_OPTIONS)[number],
      });
    }
    return opts;
  }, [minPosts, t]);

  if (isLoading && !data) return <Skeleton active />;
  if ((error && !data) || !data || !Object.keys(data).length) {
    return (
      <Alert
        action={<Button onClick={() => void mutate()}>{t('prompt.load')}</Button>}
        title={t('prompt.loadError')}
        type="error"
      />
    );
  }
  if (!['tab_txt2img', 'tab_img2img'].includes(currentTab)) return null;

  const renderTagButton = (key: string, tagData: PromptTag, context?: string) => {
    const normName = normalizePickerTag(tagData.name);
    const isActive = activeSet.has(normName);
    const label = isCN && tagData.langName ? tagData.langName : tagData.name;
    const formattedCount = formatCompactCount(tagData.count);
    const countLabel = formattedCount
      ? t('prompt.postsCount', {
          defaultValue: `${formattedCount} posts`,
          formatted: formattedCount,
        })
      : tagData.core
        ? t('prompt.coreTag', { defaultValue: 'Core / Meta' })
        : '';

    const tooltipParts = [context, countLabel].filter(Boolean).join(' • ');

    let styleProps: CSSProperties = { flex: 1 };
    if (!isActive && setting.highlightTagColors) {
      const liveColor = colorVersion >= 0 ? getCachedTagColor(tagData.name, isDarkMode) : undefined;
      const color = liveColor || getFallbackCategoryColor(tagData.c, isDarkMode);
      if (color) {
        styleProps = {
          ...styleProps,
          borderColor: `color-mix(in srgb, ${color} 45%, transparent)`,
          color,
        };
      }
    }

    return (
      <Button
        key={key}
        onClick={() => handleTagUpdate({ id: key, text: tagData.name })}
        size={'small'}
        style={styleProps}
        title={tooltipParts || undefined}
        type={isActive ? 'primary' : 'dashed'}
      >
        {isCN && tagData.langName ? (
          <Flexbox gap={2}>
            <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1 }}>{tagData.langName}</div>
            <div style={{ fontSize: 12, lineHeight: 1, opacity: 0.75 }}>{tagData.name}</div>
          </Flexbox>
        ) : (
          label
        )}
      </Button>
    );
  };

  return (
    <Flexbox gap={8}>
      <Flexbox align="center" gap={6} horizontal style={{ flexWrap: 'wrap' }}>
        <Segmented
          onChange={(val) => setTarget(val as PromptTarget)}
          options={[
            { label: t('prompt.positive'), value: 'positive' },
            { label: t('prompt.negative'), value: 'negative' },
          ]}
          size="small"
          value={target}
        />
        <Segmented
          onChange={(val) =>
            void onSetSetting({
              promptPickerSource: val as 'danbooru' | 'gelbooru' | 'both',
            })
          }
          options={[
            { label: 'Danbooru', value: 'danbooru' },
            { label: 'Gelbooru', value: 'gelbooru' },
            { label: t('prompt.bothSources', { defaultValue: 'Both' }), value: 'both' },
          ]}
          size="small"
          value={source}
        />
        <Select
          aria-label={t('prompt.volume', { defaultValue: 'Volume' })}
          onChange={(val) => void onSetSetting({ promptPickerMinPosts: Number(val) })}
          options={volumeOptions}
          popupMatchSelectWidth={false}
          size="small"
          value={minPosts}
        />
        <Button
          onClick={() => void onSetSetting({ promptPickerNsfw: !nsfw })}
          size="small"
          type={nsfw ? 'primary' : 'default'}
        >
          {t('prompt.nsfw', { defaultValue: 'NSFW' })}
        </Button>
        <Tag style={{ marginInlineEnd: 0 }}>
          {t('prompt.tagsCount', {
            count: totalUnique,
            defaultValue: `${totalUnique} tags`,
          })}
        </Tag>
      </Flexbox>

      <Input
        allowClear
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={t('prompt.searchPlaceholder', { defaultValue: 'Search tags...' })}
        prefix={<Search size={13} style={{ opacity: 0.55 }} />}
        size="small"
        value={searchQuery}
      />

      {searchQuery.trim() ? (
        <>
          <Flexbox align="center" horizontal justify="space-between">
            <span className="lobe-prompt-picker-heading">{t('prompt.area.tag')}</span>
            {searchResult.total > 0 && (
              <span style={{ fontSize: 12, opacity: 0.65 }}>
                {t('prompt.searchMatches', {
                  defaultValue: `${searchResult.items.length} of ${searchResult.total} matches`,
                  shown: searchResult.items.length,
                  total: searchResult.total,
                })}
              </span>
            )}
          </Flexbox>
          {visibleButtons.length > 0 ? (
            <Flexbox gap={4} horizontal style={{ flexWrap: 'wrap' }}>
              {visibleButtons.map((item) => renderTagButton(item.key, item.tag, item.context))}
            </Flexbox>
          ) : (
            <span style={{ fontSize: 12, opacity: 0.65 }}>
              {t('prompt.noMatches', { defaultValue: 'No matching tags found' })}
            </span>
          )}
        </>
      ) : (
        <>
          <span className="lobe-prompt-picker-heading">{t('prompt.area.object')}</span>
          <Flexbox gap={4} horizontal style={{ flexWrap: 'wrap' }}>
            {Object.entries(data).map(([key, obj], index) => {
              const name = isCN && obj.langName ? obj.langName : obj.name;
              const isActive = activeObject ? activeObject === key : index === 0;
              return (
                <Button
                  key={key}
                  onClick={() => {
                    setActiveObject(key);
                    setActiveAttribute(Object.keys(data[key].children)[0]);
                  }}
                  size={'small'}
                  style={{ flex: 1 }}
                  type={isActive ? 'primary' : 'default'}
                >
                  {name}
                </Button>
              );
            })}
          </Flexbox>
          <span className="lobe-prompt-picker-heading">{t('prompt.area.attribute')}</span>
          <Flexbox gap={4} horizontal style={{ flexWrap: 'wrap' }}>
            {activeObject &&
              data[activeObject] &&
              Object.entries(data[activeObject].children).map(([key, attr], index) => {
                const name = isCN && attr.langName ? attr.langName : attr.name;
                const isActive = activeAttribute ? activeAttribute === key : index === 0;
                return (
                  <Button
                    key={key}
                    onClick={() => setActiveAttribute(key)}
                    size={'small'}
                    style={{ flex: 1 }}
                    type={isActive ? 'primary' : 'default'}
                  >
                    {name}
                  </Button>
                );
              })}
          </Flexbox>
          <span className="lobe-prompt-picker-heading">{t('prompt.area.tag')}</span>
          <Flexbox gap={4} horizontal style={{ flexWrap: 'wrap' }}>
            {visibleButtons.map((item) => renderTagButton(item.key, item.tag))}
          </Flexbox>
        </>
      )}
    </Flexbox>
  );
});

export default PromptPicker;
