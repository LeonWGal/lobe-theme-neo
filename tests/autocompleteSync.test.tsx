import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { connectAutocomplete } from '@/features/Autocomplete/presentation';
import { SettingDraftContext } from '@/features/Setting/Draft';
import FormAutocomplete from '@/features/Setting/Form/Autocomplete';
import { useAppStore } from '@/store';
import { DEFAULT_SETTING } from '@/store/initialState';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.stubGlobal('matchMedia', (query: string) => ({
  addEventListener: vi.fn(),
  matches: false,
  media: query,
  removeEventListener: vi.fn(),
}));

const makeOptions = (overrides: Record<string, unknown> = {}) => ({
  animaArtistPrefix: 'Off' as const,
  appendComma: true,
  appendSpace: true,
  chantFile: '',
  delayTime: 100,
  dictionary: '',
  dimUsedTags: true,
  escapeParentheses: true,
  extraAddMode: 'Insert after' as const,
  extraFiles: [] as string[],
  formatMode: 'Off' as const,
  frequencySort: true,
  history: 'inherit' as const,
  limit: 20,
  loraArchFilter: 'Show matching first' as const,
  mode: 'lobe' as const,
  modelKeywordCompletion: 'Only user list' as const,
  modelKeywordLocation: 'Start of prompt' as const,
  negative: 'inherit' as const,
  placement: 'field' as const,
  replaceUnderscores: true,
  selectUsedTag: true,
  useWildcards: true,
  ...overrides,
});

const renderAutocompleteForm = () =>
  render(
    <SettingDraftContext.Provider
      value={{
        apply: vi.fn().mockResolvedValue(undefined),
        dirty: false,
        draft: { ...DEFAULT_SETTING },
        saving: false,
        updateDraft: vi.fn(),
      }}
    >
      <FormAutocomplete />
    </SettingDraftContext.Provider>,
  );

describe('Autocomplete settings sync and provider status', () => {
  beforeEach(() => {
    useAppStore.setState({ setting: { ...DEFAULT_SETTING } });
  });

  afterEach(() => {
    delete document.documentElement.dataset.lobeAutocompleteProvider;
    delete (window as { lobeTagComplete?: unknown }).lobeTagComplete;
    vi.unstubAllGlobals();
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener: vi.fn(),
      matches: false,
      media: query,
      removeEventListener: vi.fn(),
    }));
  });

  it('refreshes engine when any autocomplete option changes and skips identical settings', () => {
    const refresh = vi.fn();
    const setPresentation = vi.fn();
    (window as { lobeTagComplete?: unknown }).lobeTagComplete = { refresh, setPresentation };

    let current = makeOptions();
    const disconnect = connectAutocomplete(
      () => current,
      () => 'Loading...',
    );

    window.dispatchEvent(new CustomEvent('lobe:settings'));
    expect(refresh).not.toHaveBeenCalled();

    const changes: Record<string, unknown>[] = [
      { extraFiles: ['EnglishDictionary.csv'] },
      { chantFile: 'demo-chants.json' },
      { animaArtistPrefix: 'Auto' },
      { formatMode: 'Manual (Alt+Shift+F)' },
      { modelKeywordLocation: 'After LORA' },
    ];

    for (const patch of changes) {
      current = makeOptions({ ...current, ...patch });
      window.dispatchEvent(new CustomEvent('lobe:settings'));
    }

    expect(refresh).toHaveBeenCalledTimes(changes.length);

    current = makeOptions({ ...current });
    window.dispatchEvent(new CustomEvent('lobe:settings'));
    expect(refresh).toHaveBeenCalledTimes(changes.length);

    disconnect?.();
  });

  it('shows external TagComplete warning when catalog fails and an external provider is active', async () => {
    document.documentElement.dataset.lobeAutocompleteProvider = 'tagcomplete';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    renderAutocompleteForm();

    await waitFor(() => {
      expect(screen.getByText('autocomplete.externalActive')).toBeInTheDocument();
    });
    expect(screen.queryByText('autocomplete.unavailable')).not.toBeInTheDocument();
  });

  it('shows unavailable info when catalog fails and no external provider is active', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    renderAutocompleteForm();

    await waitFor(() => {
      expect(screen.getByText('autocomplete.unavailable')).toBeInTheDocument();
    });
    expect(screen.queryByText('autocomplete.externalActive')).not.toBeInTheDocument();
  });
});
