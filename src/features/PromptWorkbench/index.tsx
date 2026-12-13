import {
  ChevronDown,
  ChevronRight,
  Dices,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Tags,
  Wand2,
} from 'lucide-react';
import { Suspense, lazy, memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { readWorkspace, resolveWorkbenchLayout } from '@/features/Workspace/model';
import { useAppStore } from '@/store';
import { isPromptOutputMutation } from '@/utils/promptMutations';

import { useStyles } from './style';

const PromptPicker = lazy(() => import('@/components/PromptEditor/PromptPicker'));

type GenTab = 'txt2img' | 'img2img';
type PanelKey = 'styles' | 'dynamic' | 'picker' | 'tipo' | 'gacha';

interface WorkbenchState {
  open: Record<PanelKey, boolean>;
}

const DEFAULT_STATE: WorkbenchState = {
  open: {
    dynamic: false,
    gacha: false,
    picker: false,
    styles: false,
    tipo: false,
  },
};

const STORAGE_PREFIX = 'lobe-prompt-workbench:';

function readState(tab: GenTab): WorkbenchState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${tab}`);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      open: {
        ...DEFAULT_STATE.open,
        ...parsed?.open,
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeState(tab: GenTab, state: WorkbenchState) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${tab}`, JSON.stringify(state));
  } catch {
    /* ignore storage errors */
  }
}

function ensureHiddenStyle() {
  const id = 'lobe-prompt-workbench-style';
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = `
    [data-lobe-workbench-hidden='true'] { display: none !important; }
    [data-lobe-workbench-active='true'] { gap: 6px !important; }
    [data-lobe-workbench-active='true'] > .gradio-row,
    [data-lobe-workbench-active='true'] > [id$='_prompt_row'],
    [data-lobe-workbench-active='true'] > [id$='_neg_prompt_row'] {
      margin: 0 !important;
      gap: 6px !important;
    }
    [data-lobe-workbench-active='true'] > [id$='_prompt_row'] > .form,
    [data-lobe-workbench-active='true'] > [id$='_neg_prompt_row'] > .form {
      margin: 0 !important;
    }
    [data-lobe-workbench-active='true'] textarea[data-lobe-tipo-prompt],
    [data-lobe-workbench-active='true'] textarea[placeholder*="for TIPO"] {
      min-height: 42px !important;
      rows: 2;
    }
    [data-lobe-workbench-active='true'] .gradio-textbox {
      margin: 0 !important;
    }
    [data-lobe-workbench-active='true'] .lobe-workbench-bottom {
      margin-top: 2px !important;
    }
  `;
  document.head.append(style);
}

function findTipoPromptElements(container: HTMLElement): HTMLElement[] {
  const found = new Set<HTMLElement>();
  const textareas = container.querySelectorAll<HTMLTextAreaElement>(
    'textarea[data-lobe-tipo-prompt], textarea[placeholder*="for TIPO"]',
  );
  for (const ta of textareas) {
    let node: HTMLElement | null = ta;
    while (node && node.parentElement !== container) {
      node = node.parentElement;
    }
    if (node && node.parentElement === container) {
      found.add(node);
    }
  }
  for (const child of Array.from(container.children) as HTMLElement[]) {
    if (
      child.classList.contains('lobe-workbench-top') ||
      child.classList.contains('lobe-workbench-bottom') ||
      /_(prompt_row|neg_prompt_row|tools)$/.test(child.id)
    ) {
      continue;
    }
    const btn = child.querySelector('button');
    if (
      btn &&
      child.querySelectorAll('textarea').length === 0 &&
      /^(generate prompt|создать промпт)$/i.test(btn.textContent?.trim() ?? '')
    ) {
      found.add(child);
    }
  }
  return [...found];
}

interface Availability {
  dynamic: boolean;
  dynamicEnabled: boolean;
  gacha: boolean;
  gachaEnabled: boolean;
  gachaToggle: boolean;
  styles: boolean;
  tipo: boolean;
  tipoEnabled: boolean;
  tipoPrompt: boolean;
}

type ExtensionKey = 'dynamic' | 'tipo' | 'gacha';

function findExtensionEl(
  tabRoot: ParentNode,
  slot: HTMLElement | null,
  tab: GenTab,
  kind: ExtensionKey,
): HTMLElement | null {
  if (kind === 'dynamic') {
    return (
      slot?.querySelector<HTMLElement>('#sddp-dynamic-prompting') ||
      tabRoot.querySelector<HTMLElement>('#sddp-dynamic-prompting')
    );
  }
  if (kind === 'tipo') {
    return (
      slot?.querySelector<HTMLElement>(`#${tab}_tipo_accordion`) ||
      tabRoot.querySelector<HTMLElement>(`#${tab}_tipo_accordion`)
    );
  }
  return (
    slot?.querySelector<HTMLElement>(`#${tab}_booru_gacha_lite, .booru-gacha-lite`) ||
    tabRoot.querySelector<HTMLElement>(`#${tab}_booru_gacha_lite, .booru-gacha-lite`)
  );
}

function findExtensionCheckboxes(
  tabRoot: ParentNode,
  slot: HTMLElement | null,
  tab: GenTab,
  kind: ExtensionKey,
): { backing: HTMLInputElement | null; control: HTMLInputElement | null } {
  const el = findExtensionEl(tabRoot, slot, tab, kind);
  if (kind === 'dynamic') {
    const control = el?.querySelector<HTMLInputElement>('#sddp-dynamic-prompts-enabled input[type="checkbox"]') ?? null;
    return { backing: null, control };
  }
  if (kind === 'tipo') {
    const visible = el?.querySelector<HTMLInputElement>(
      `#${tab}_tipo_enabled input[type="checkbox"], .label-wrap input[type="checkbox"], summary input[type="checkbox"]`,
    ) ?? null;
    const backing = tabRoot.querySelector<HTMLInputElement>(`#${tab}_tipo_accordion-checkbox input[type="checkbox"]`);
    return { backing, control: visible || backing };
  }
  const visible =
    el?.querySelector<HTMLInputElement>(
      `#${tab}_booru_gacha_lite_enabled input[type="checkbox"], .label-wrap input[type="checkbox"], summary input[type="checkbox"]`,
    ) ?? null;
  const backing = tabRoot.querySelector<HTMLInputElement>(`#${tab}_booru_gacha_lite-checkbox input[type="checkbox"]`);
  const fallbackBodyBox =
    el?.querySelector<HTMLInputElement>('.gacha-autogacha-controls-row input[type="checkbox"]') ?? null;
  return { backing, control: visible || backing || fallbackBodyBox };
}

function ensureSlotAccordionOpen(
  slot: HTMLDivElement | null,
  selector: string,
  checkbox?: HTMLInputElement | null,
) {
  if (!slot) return;
  slot.classList.remove('lobe-folded');
  slot.querySelectorAll<HTMLElement>('.lobe-folded').forEach((node) => node.classList.remove('lobe-folded'));

  const wrap = slot.querySelector<HTMLElement>(selector);
  if (!wrap) return;
  const details = wrap.closest('details');
  if (details) {
    if (!details.open) details.open = true;
    return;
  }

  const accordion = wrap.closest<HTMLElement>('.input-accordion');
  if (!wrap.classList.contains('open')) {
    if (accordion && checkbox?.classList.contains('input-accordion-checkbox') && !checkbox.checked) {
      // Clicking the visible checkbox twice flips InputAccordion into unlinked mode
      // with zero net change to its enabled state before opening the body.
      checkbox.click();
      checkbox.click();
    }
    wrap.click();
  }

  const revealBody = () => {
    const body = wrap.nextElementSibling;
    if (body instanceof HTMLElement && body.style.display === 'none') {
      wrap.classList.add('open');
      body.style.display = 'block';
    }
  };
  revealBody();
  queueMicrotask(revealBody);
}

const TabWorkbench = memo<{ tab: GenTab }>(({ tab }) => {
  const { cx, styles } = useStyles();
  const { t } = useTranslation();
  const hideTipoPrompt = useAppStore((s) => s.setting.hideTipoPrompt);
  const workspaceLayoutSetting = useAppStore((s) => s.setting.workspaceLayout);
  const layoutSplitPreview = useAppStore((s) => s.setting.layoutSplitPreview);
  const studioHideSettingsByDefault = useAppStore((s) => s.setting.studioHideSettingsByDefault);
  const onSetSetting = useAppStore((s) => s.onSetSetting);
  const { layout } = readWorkspace(workspaceLayoutSetting);
  const placement = layout[tab]?.placement;
  const isStudioMode = placement === 'studio';
  const splitActive =
    placement === 'threeCol' || placement === 'threeColPreviewLeft'
      ? true
      : placement === 'studio'
        ? false
        : (layout[tab]?.splitPreview ?? layoutSplitPreview);
  const wbLayout = resolveWorkbenchLayout(splitActive);
  const [studioParamsOpen, setStudioParamsOpen] = useState<boolean>(() => !studioHideSettingsByDefault);
  useEffect(() => {
    setStudioParamsOpen(!studioHideSettingsByDefault);
  }, [studioHideSettingsByDefault, isStudioMode]);
  const [state, setState] = useState<WorkbenchState>(() => readState(tab));
  const [hosts, setHosts] = useState<{ bottom: HTMLDivElement; stage: HTMLDivElement; top: HTMLDivElement } | null>(null);
  const [avail, setAvail] = useState<Availability>({
    dynamic: false,
    dynamicEnabled: false,
    gacha: false,
    gachaEnabled: false,
    gachaToggle: false,
    styles: false,
    tipo: false,
    tipoEnabled: false,
    tipoPrompt: false,
  });

  const toolsSlotRef = useRef<HTMLDivElement>(null);
  const stylesSlotRef = useRef<HTMLDivElement>(null);
  const dynamicSlotRef = useRef<HTMLDivElement>(null);
  const tipoSlotRef = useRef<HTMLDivElement>(null);
  const gachaSlotRef = useRef<HTMLDivElement>(null);

  const movedRef = useRef(new Map<HTMLElement, Comment>());
  const hostsRef = useRef<{ bottom: HTMLDivElement; stage: HTMLDivElement; top: HTMLDivElement } | null>(null);
  const wbLayoutRef = useRef(wbLayout);
  wbLayoutRef.current = wbLayout;
  const syncRef = useRef<() => void>(() => {});

  const updateState = useCallback(
    (updater: (prev: WorkbenchState) => WorkbenchState) => {
      setState((prev) => {
        const next = updater(prev);
        writeState(tab, next);
        return next;
      });
    },
    [tab],
  );

  const togglePanel = useCallback(
    (key: PanelKey) => {
      updateState((prev) => {
        const nextOpen = !prev.open[key];
        return {
          ...prev,
          open: {
            ...DEFAULT_STATE.open,
            [key]: nextOpen,
          },
        };
      });
    },
    [updateState],
  );

  const moveNode = useCallback((el: HTMLElement | null, target: HTMLElement | null) => {
    if (!el || !target || el.parentElement === target) return;
    if (!movedRef.current.has(el)) {
      const anchor = document.createComment(`lobe-workbench-${tab}-origin`);
      el.before(anchor);
      movedRef.current.set(el, anchor);
    }
    target.append(el);
  }, [tab]);

  // Mount top/bottom hosts into #${tab}_prompt_container and keep native nodes synced
  useEffect(() => {
    ensureHiddenStyle();
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    let frame = 0;

    const sync = () => {
      frame = 0;
      const container = root.querySelector<HTMLElement>(`#${tab}_prompt_container`);
      const tabRoot = root.querySelector<HTMLElement>(`#tab_${tab}`) || root;
      if (!container) return;
      container.dataset.lobeWorkbenchActive = 'true';

      if (!hostsRef.current) {
        const top = document.createElement('div');
        top.className = 'lobe-workbench-top';
        const bottom = document.createElement('div');
        bottom.className = 'lobe-workbench-bottom';
        const stage = document.createElement('div');
        stage.className = 'lobe-workbench-stage';
        hostsRef.current = { bottom, stage, top };
        setHosts({ bottom, stage, top });
      }

      const { top, bottom, stage } = hostsRef.current;
      if (top.parentElement !== container || container.firstElementChild !== top) {
        container.prepend(top);
      }
      if (bottom.parentElement !== container || container.lastElementChild !== bottom) {
        container.append(bottom);
      }
      const topRow = root.querySelector<HTMLElement>(`#${tab}_toprow`);
      const stageTarget = wbLayoutRef.current === 'stage' && topRow ? topRow : bottom;
      if (stage.parentElement !== stageTarget) {
        stageTarget.append(stage);
      }

      const tools = root.querySelector<HTMLElement>(`#${tab}_tools`);
      const stylesRow = root.querySelector<HTMLElement>(`#${tab}_styles_row`);
      const dynamicEl = findExtensionEl(tabRoot, dynamicSlotRef.current, tab, 'dynamic');
      const tipoEl = findExtensionEl(tabRoot, tipoSlotRef.current, tab, 'tipo');
      const gachaEl = findExtensionEl(tabRoot, gachaSlotRef.current, tab, 'gacha');

      moveNode(tools, toolsSlotRef.current);
      moveNode(stylesRow, stylesSlotRef.current);
      moveNode(dynamicEl, dynamicSlotRef.current);
      moveNode(tipoEl, tipoSlotRef.current);
      moveNode(gachaEl, gachaSlotRef.current);

      const dynamicBoxes = findExtensionCheckboxes(tabRoot, dynamicSlotRef.current, tab, 'dynamic');
      const tipoBoxes = findExtensionCheckboxes(tabRoot, tipoSlotRef.current, tab, 'tipo');
      const gachaBoxes = findExtensionCheckboxes(tabRoot, gachaSlotRef.current, tab, 'gacha');

      const tipoPromptEls = findTipoPromptElements(container);
      const next: Availability = {
        dynamic: Boolean(dynamicEl),
        dynamicEnabled: Boolean(dynamicBoxes.control?.checked),
        gacha: Boolean(gachaEl),
        gachaEnabled: Boolean(gachaBoxes.control?.checked),
        gachaToggle: Boolean(gachaBoxes.control),
        styles: Boolean(stylesRow),
        tipo: Boolean(tipoEl),
        tipoEnabled: Boolean(tipoBoxes.control?.checked),
        tipoPrompt: tipoPromptEls.length > 0,
      };
      setAvail((prev) =>
        prev.dynamic === next.dynamic &&
        prev.dynamicEnabled === next.dynamicEnabled &&
        prev.gacha === next.gacha &&
        prev.gachaEnabled === next.gachaEnabled &&
        prev.gachaToggle === next.gachaToggle &&
        prev.styles === next.styles &&
        prev.tipo === next.tipo &&
        prev.tipoEnabled === next.tipoEnabled &&
        prev.tipoPrompt === next.tipoPrompt
          ? prev
          : next,
      );
    };
    syncRef.current = sync;

    const observer = new MutationObserver((mutations) => {
      if (frame) return;
      const relevant = mutations.some(
        (m) =>
          !isPromptOutputMutation(m) &&
          (m.addedNodes.length > 0 || m.removedNodes.length > 0),
      );
      if (relevant) frame = requestAnimationFrame(sync);
    });

    const observeTarget = root.querySelector(`#tab_${tab}`) || root;
    observer.observe(observeTarget, { childList: true, subtree: true });
    sync();

    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      const fallbackHost =
        root.querySelector<HTMLElement>(`#${tab}_settings`) ||
        root.querySelector<HTMLElement>(`#${tab}_prompt_container`);
      for (const [el, anchor] of movedRef.current) {
        if (anchor.isConnected) {
          anchor.before(el);
          anchor.remove();
        } else if (fallbackHost && el.isConnected) {
          fallbackHost.append(el);
        }
      }
      movedRef.current.clear();
      hostsRef.current?.top.remove();
      hostsRef.current?.bottom.remove();
      hostsRef.current?.stage.remove();
      hostsRef.current = null;
      const container = root.querySelector<HTMLElement>(`#${tab}_prompt_container`);
      if (container) {
        delete container.dataset.lobeWorkbenchActive;
      }
      const topRow = root.querySelector<HTMLElement>(`#${tab}_toprow`);
      if (topRow) delete topRow.dataset.lobeStageOpen;
    };
  }, [moveNode, tab]);

  // Move stage host cleanly between #${tab}_toprow (Variant A) and bottom (Variant B)
  useEffect(() => {
    if (!hosts) return;
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const topRow = root.querySelector<HTMLElement>(`#${tab}_toprow`);
    const stageTarget = wbLayout === 'stage' && topRow ? topRow : hosts.bottom;
    if (hosts.stage.parentElement !== stageTarget) {
      stageTarget.append(hosts.stage);
    }
  }, [hosts, tab, wbLayout]);

  // Re-attach moved nodes synchronously before paint when refs become ready
  useLayoutEffect(() => {
    if (!hosts) return;
    syncRef.current();
  }, [hosts, state.open.dynamic, state.open.gacha, state.open.tipo, tab]);

  // Toggle visibility of TIPO prompt boxes and Generate Prompt button
  useEffect(() => {
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const container = root.querySelector<HTMLElement>(`#${tab}_prompt_container`);
    if (!container) return;
    const elements = findTipoPromptElements(container);
    for (const el of elements) {
      if (hideTipoPrompt) el.dataset.lobeWorkbenchHidden = 'true';
      else delete el.dataset.lobeWorkbenchHidden;
    }
    return () => {
      for (const el of elements) {
        delete el.dataset.lobeWorkbenchHidden;
      }
    };
  }, [hideTipoPrompt, hosts, avail.tipoPrompt, tab]);

  // Auto-open Gradio's inner accordion whenever Dynamic Prompts / TIPO / Booru Gacha panel is open
  useEffect(() => {
    if (!hosts) return;
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const tabRoot = root.querySelector<HTMLElement>(`#tab_${tab}`) || root;
    if (avail.dynamic && state.open.dynamic) {
      ensureSlotAccordionOpen(
        dynamicSlotRef.current,
        '#sddp-dynamic-prompting .label-wrap, #sddp-dynamic-prompting summary',
      );
    }
    if (avail.tipo && state.open.tipo) {
      const { control } = findExtensionCheckboxes(tabRoot, tipoSlotRef.current, tab, 'tipo');
      ensureSlotAccordionOpen(tipoSlotRef.current, '.label-wrap, summary', control);
    }
    if (avail.gacha && state.open.gacha) {
      const { control } = findExtensionCheckboxes(tabRoot, gachaSlotRef.current, tab, 'gacha');
      ensureSlotAccordionOpen(gachaSlotRef.current, '.label-wrap, summary', control);
    }
  }, [
    avail.dynamic,
    avail.gacha,
    avail.tipo,
    hosts,
    state.open.dynamic,
    state.open.gacha,
    state.open.tipo,
    tab,
  ]);

  const toggleExtension = useCallback(
    (kind: ExtensionKey) => {
      const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
      const tabRoot = root.querySelector<HTMLElement>(`#tab_${tab}`) || root;
      const slot =
        kind === 'dynamic'
          ? dynamicSlotRef.current
          : kind === 'tipo'
            ? tipoSlotRef.current
            : gachaSlotRef.current;
      const { backing, control } = findExtensionCheckboxes(tabRoot, slot, tab, kind);
      if (!control) return;

      const nextChecked = !control.checked;
      if (control.classList.contains('input-accordion-checkbox') || backing !== control) {
        // Clicking the native checkbox toggles InputAccordion without expanding the accordion
        // or tripping single-accordion handlers; backing checkbox updates via Gradio/inputAccordion.
        control.click();
      } else {
        control.checked = nextChecked;
        control.dispatchEvent(new Event('input', { bubbles: true }));
        control.dispatchEvent(new Event('change', { bubbles: true }));
        (window as Window & { updateInput?: (el: HTMLElement) => void }).updateInput?.(control);
      }

      const finalChecked = Boolean(control.checked);
      setAvail((prev) => {
        if (kind === 'dynamic') return { ...prev, dynamicEnabled: finalChecked };
        if (kind === 'tipo') return { ...prev, tipoEnabled: finalChecked };
        return { ...prev, gachaEnabled: finalChecked };
      });
    },
    [tab],
  );

  // Listen to Dynamic Prompts, TIPO, and Booru Gacha enabled checkbox changes
  useEffect(() => {
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const tabRoot = root.querySelector<HTMLElement>(`#tab_${tab}`) || root;
    const onCheckboxSync = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return;
      if (target.closest('#sddp-dynamic-prompts-enabled')) {
        setAvail((prev) => (prev.dynamicEnabled === target.checked ? prev : { ...prev, dynamicEnabled: target.checked }));
        return;
      }
      if (
        target.closest(`#${tab}_tipo_accordion`) ||
        target.closest(`#${tab}_tipo_accordion-checkbox`) ||
        target.closest(`#${tab}_tipo_enabled`)
      ) {
        const { control } = findExtensionCheckboxes(tabRoot, tipoSlotRef.current, tab, 'tipo');
        const next = Boolean((control ?? target).checked);
        setAvail((prev) => (prev.tipoEnabled === next ? prev : { ...prev, tipoEnabled: next }));
        return;
      }
      if (
        target.closest(`#${tab}_booru_gacha_lite`) ||
        target.closest(`#${tab}_booru_gacha_lite-checkbox`) ||
        target.closest('.booru-gacha-lite') ||
        target.closest('.gacha-autogacha-controls-row')
      ) {
        const { control } = findExtensionCheckboxes(tabRoot, gachaSlotRef.current, tab, 'gacha');
        const next = Boolean((control ?? target).checked);
        setAvail((prev) => (prev.gachaEnabled === next ? prev : { ...prev, gachaEnabled: next }));
      }
    };
    tabRoot.addEventListener('change', onCheckboxSync);
    tabRoot.addEventListener('input', onCheckboxSync);
    return () => {
      tabRoot.removeEventListener('change', onCheckboxSync);
      tabRoot.removeEventListener('input', onCheckboxSync);
    };
  }, [hosts, tab]);

  const hasOpenPanel =
    (avail.styles && state.open.styles) ||
    (avail.dynamic && state.open.dynamic) ||
    state.open.picker ||
    (avail.tipo && state.open.tipo) ||
    (avail.gacha && state.open.gacha);

  // Sync stage-open and studio-collapsed attributes on toprow and tab root
  useEffect(() => {
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const topRow = root.querySelector<HTMLElement>(`#${tab}_toprow`);
    if (topRow) {
      if (wbLayout === 'stage' && hasOpenPanel) topRow.dataset.lobeStageOpen = 'true';
      else delete topRow.dataset.lobeStageOpen;
    }
    const tabNode = root.querySelector<HTMLElement>(`#tab_${tab}`);
    if (tabNode) {
      if (isStudioMode) tabNode.dataset.lobeStudioCollapsed = studioParamsOpen ? 'false' : 'true';
      else delete tabNode.dataset.lobeStudioCollapsed;
    }
  }, [hasOpenPanel, hosts, isStudioMode, studioParamsOpen, tab, wbLayout]);

  if (!hosts) return null;

  const topContent = (
    <div className={styles.topBar}>
      <div className={styles.toolsHost} ref={toolsSlotRef} />
    </div>
  );

  const hasExtensions = avail.dynamic || avail.tipo || avail.gacha || avail.tipoPrompt;

  const renderExtensionCapsule = ({
    enabled,
    hasToggle = true,
    icon,
    key,
    label,
    open,
  }: {
    enabled: boolean;
    hasToggle?: boolean;
    icon: typeof Wand2;
    key: ExtensionKey;
    label: string;
    open: boolean;
  }) => {
    const Icon = icon;
    return (
      <div
        className={cx(
          styles.capsule,
          enabled && styles.capsuleEnabled,
          open && styles.capsuleActive,
        )}
        key={key}
      >
        <button
          aria-expanded={open}
          className={cx(styles.capsuleMain, open && styles.capsuleMainActive)}
          onClick={() => togglePanel(key)}
          type="button"
        >
          <Icon className={styles.pillIcon} size={13} />
          <span>{label}</span>
          {open ? (
            <ChevronDown className={styles.pillChevron} size={13} />
          ) : (
            <ChevronRight className={styles.pillChevron} size={13} />
          )}
        </button>
        {hasToggle && (
          <button
            aria-checked={enabled}
            aria-label={t('prompt.workbench.toggleExtension', {
              defaultValue: 'Toggle {{name}}',
              name: label,
            })}
            className={styles.capsuleSwitch}
            onClick={(e) => {
              e.stopPropagation();
              toggleExtension(key);
            }}
            role="switch"
            title={t('prompt.workbench.toggleExtension', {
              defaultValue: 'Toggle {{name}}',
              name: label,
            })}
            type="button"
          >
            <span className={cx(styles.capsuleTrack, enabled && styles.capsuleTrackOn)}>
              <span className={cx(styles.capsuleThumb, enabled && styles.capsuleThumbOn)} />
            </span>
          </button>
        )}
      </div>
    );
  };

  const bottomContent = (
    <div className={styles.bottomWrap}>
      <div className={styles.pillBar}>
        <div
          aria-label={t('prompt.workbench.builtIn', { defaultValue: 'Built-in' })}
          className={styles.groupBlock}
          role="group"
        >
          {avail.styles && (
            <button
              aria-expanded={state.open.styles}
              className={cx(styles.pill, state.open.styles && styles.pillActive)}
              onClick={() => togglePanel('styles')}
              type="button"
            >
              <Palette className={styles.pillIcon} size={13} />
              <span>{t('prompt.workbench.styles', { defaultValue: 'Styles' })}</span>
              {state.open.styles ? (
                <ChevronDown className={styles.pillChevron} size={13} />
              ) : (
                <ChevronRight className={styles.pillChevron} size={13} />
              )}
            </button>
          )}
          <button
            aria-expanded={state.open.picker}
            className={cx(styles.pill, state.open.picker && styles.pillActive)}
            onClick={() => togglePanel('picker')}
            type="button"
          >
            <Tags className={styles.pillIcon} size={13} />
            <span>{t('prompt.workbench.picker', { defaultValue: 'Tag Picker' })}</span>
            {state.open.picker ? (
              <ChevronDown className={styles.pillChevron} size={13} />
            ) : (
              <ChevronRight className={styles.pillChevron} size={13} />
            )}
          </button>
        </div>

        {hasExtensions && (
          <>
            <span aria-hidden="true" className={styles.groupDivider} />
            <div
              aria-label={t('prompt.workbench.extensions', { defaultValue: 'Extensions' })}
              className={styles.extensionsCluster}
              role="group"
            >
              <span className={styles.groupTag}>
                {t('prompt.workbench.extensions', { defaultValue: 'Extensions' })}
              </span>
              {avail.dynamic &&
                renderExtensionCapsule({
                  enabled: avail.dynamicEnabled,
                  icon: Wand2,
                  key: 'dynamic',
                  label: 'Dynamic Prompts',
                  open: state.open.dynamic,
                })}
              {avail.tipo &&
                renderExtensionCapsule({
                  enabled: avail.tipoEnabled,
                  icon: Sparkles,
                  key: 'tipo',
                  label: 'TIPO',
                  open: state.open.tipo,
                })}
              {avail.tipoPrompt && (
                <button
                  aria-pressed={!hideTipoPrompt}
                  className={cx(styles.pill, !hideTipoPrompt && styles.pillEnabled)}
                  onClick={() => void onSetSetting({ hideTipoPrompt: !hideTipoPrompt })}
                  type="button"
                >
                  <span className={cx(styles.capsuleTrack, !hideTipoPrompt && styles.capsuleTrackOn)}>
                    <span className={cx(styles.capsuleThumb, !hideTipoPrompt && styles.capsuleThumbOn)} />
                  </span>
                  <span>{t('prompt.workbench.tipoPrompt', { defaultValue: 'TIPO prompt' })}</span>
                </button>
              )}
              {avail.gacha &&
                renderExtensionCapsule({
                  enabled: avail.gachaEnabled,
                  hasToggle: avail.gachaToggle,
                  icon: Dices,
                  key: 'gacha',
                  label: t('prompt.workbench.booruLite', { defaultValue: 'Booru Tags Lite' }),
                  open: state.open.gacha,
                })}
            </div>
          </>
        )}

        {isStudioMode && (
          <button
            className={cx(styles.pill, studioParamsOpen && styles.pillActive)}
            onClick={() => setStudioParamsOpen((prev) => !prev)}
            style={{ marginLeft: 'auto' }}
            type="button"
          >
            <SlidersHorizontal className={styles.pillIcon} size={13} />
            <span>
              {studioParamsOpen
                ? t('prompt.workbench.hideSettings', { defaultValue: 'Hide settings' })
                : t('prompt.workbench.settings', { defaultValue: 'Settings' })}
            </span>
          </button>
        )}
      </div>
    </div>
  );

  const stageContent = (
    <div className={styles.panelWrap} style={hasOpenPanel ? undefined : { display: 'none' }}>
      {/* Keep Gradio-backed slots mounted and toggle visibility via display */}
      <div
        className={styles.panelCard}
        ref={stylesSlotRef}
        style={avail.styles && state.open.styles ? undefined : { display: 'none' }}
      />
      <div
        className={styles.accordionSlot}
        ref={dynamicSlotRef}
        style={avail.dynamic && state.open.dynamic ? undefined : { display: 'none' }}
      />
      {state.open.picker && (
        <div className={styles.panelCard}>
          <Suspense fallback={<span role="status">{t('custom.initializing')}</span>}>
            <PromptPicker tab={`tab_${tab}`} />
          </Suspense>
        </div>
      )}
      <div
        className={styles.accordionSlot}
        ref={tipoSlotRef}
        style={avail.tipo && state.open.tipo ? undefined : { display: 'none' }}
      />
      <div
        className={styles.accordionSlot}
        ref={gachaSlotRef}
        style={avail.gacha && state.open.gacha ? undefined : { display: 'none' }}
      />
    </div>
  );

  return (
    <>
      {createPortal(topContent, hosts.top)}
      {createPortal(bottomContent, hosts.bottom)}
      {createPortal(stageContent, hosts.stage)}
    </>
  );
});

const PromptWorkbench = memo(() => (
  <>
    <TabWorkbench tab="txt2img" />
    <TabWorkbench tab="img2img" />
  </>
));

export default PromptWorkbench;
