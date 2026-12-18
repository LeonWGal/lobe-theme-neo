import { isPromptOutputMutation } from '@/utils/promptMutations';
import { useEffect } from 'react';

import { dropdownPlacement } from '@/utils/dropdownPlacement';

const selector =
  '.gradio-dropdown ul.options, .gradio-dropdown [role="listbox"]:not(input):not(select)';
const properties = ['left', 'top', 'bottom', 'width', 'max-height'];

interface MenuState {
  anchor: HTMLElement;
  previous: string | undefined;
  styles: [string, string][];
}

const createsFixedContainingBlock = (element: HTMLElement) => {
  const style = window.getComputedStyle(element);
  const webkitBackdrop = (style as CSSStyleDeclaration & { webkitBackdropFilter?: string })
    .webkitBackdropFilter;
  if (
    (style.transform && style.transform !== 'none') ||
    (style.translate && style.translate !== 'none') ||
    (style.scale && style.scale !== 'none') ||
    (style.rotate && style.rotate !== 'none') ||
    (style.filter && style.filter !== 'none') ||
    (style.backdropFilter && style.backdropFilter !== 'none') ||
    (webkitBackdrop && webkitBackdrop !== 'none') ||
    (style.perspective && style.perspective !== 'none')
  ) {
    return true;
  }
  if (/\b(?:layout|paint|strict|content)\b/.test(style.contain || '')) return true;
  if (
    /\b(?:transform|translate|scale|rotate|filter|backdrop-filter|perspective)\b/.test(
      style.willChange || '',
    )
  ) {
    return true;
  }
  return false;
};

const findContainingBlock = (menu: HTMLElement): HTMLElement | null => {
  let node = menu.parentElement;
  while (node && node !== document.documentElement && node !== document.body) {
    if (createsFixedContainingBlock(node)) return node;
    node = node.parentElement;
  }
  return null;
};

export const useDropdownMenus = () => {
  useEffect(() => {
    const root = (typeof gradioApp === 'function' ? gradioApp() : null) || document;
    const menus = new Map<HTMLElement, MenuState>();
    let frame = 0;
    let resizeObserver: ResizeObserver | null = null;
    const restore = (menu: HTMLElement, state: MenuState) => {
      if (state.previous === undefined) delete menu.dataset.lobeMenu;
      else menu.dataset.lobeMenu = state.previous;
      properties.forEach((key, index) => {
        const [value, priority] = state.styles[index];
        if (value) menu.style.setProperty(`--lobe-menu-${key}`, value, priority);
        else menu.style.removeProperty(`--lobe-menu-${key}`);
      });
    };
    const position = () => {
      frame = 0;
      for (const [menu, state] of menus) {
        const { anchor } = state;
        if (!menu.isConnected || !anchor.isConnected) {
          restore(menu, state);
          menus.delete(menu);
          resizeObserver?.unobserve(anchor);
          continue;
        }
        const placement = dropdownPlacement(
          anchor.getBoundingClientRect(),
          window.innerWidth,
          window.innerHeight,
        );
        const cb = findContainingBlock(menu);
        const cbRect = cb?.getBoundingClientRect();
        const resolved = cbRect
          ? {
              ...placement,
              bottom:
                placement.bottom === undefined
                  ? undefined
                  : placement.bottom + cbRect.bottom - window.innerHeight,
              left: placement.left - cbRect.left,
              top: placement.top === undefined ? undefined : placement.top - cbRect.top,
            }
          : placement;
        for (const key of properties) {
          const value =
            resolved[key === 'max-height' ? 'maxHeight' : (key as keyof typeof resolved)];
          menu.style.setProperty(`--lobe-menu-${key}`, value === undefined ? 'auto' : `${value}px`);
        }
      }
    };
    const schedule = () => {
      if (menus.size && !frame) frame = requestAnimationFrame(position);
    };
    resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    const attach = (menu: HTMLElement) => {
      if (menus.has(menu)) {
        position();
        return;
      }
      const dropdown = menu.closest('.gradio-dropdown');
      const anchor =
        dropdown?.querySelector<HTMLElement>('.wrap-inner')?.closest<HTMLElement>('.wrap') ||
        dropdown?.querySelector<HTMLElement>('input')?.closest<HTMLElement>('.wrap') ||
        (dropdown as HTMLElement | null);
      if (!anchor) return;
      menus.set(menu, {
        anchor,
        previous: menu.dataset.lobeMenu,
        styles: properties.map((key) => [
          menu.style.getPropertyValue(`--lobe-menu-${key}`),
          menu.style.getPropertyPriority(`--lobe-menu-${key}`),
        ]),
      });
      menu.dataset.lobeMenu = 'true';
      resizeObserver?.observe(anchor);
      position();
      schedule();
    };
    const enhance = (node: ParentNode) => {
      if (node instanceof HTMLElement && node.matches(selector)) attach(node);
      node.querySelectorAll<HTMLElement>(selector).forEach(attach);
    };
    const observer = new MutationObserver((mutations) => {
      let removed = false;
      for (const mutation of mutations) {
        if (isPromptOutputMutation(mutation)) continue;
        if (mutation.removedNodes.length) removed = true;
        for (const node of mutation.addedNodes) if (node instanceof HTMLElement) enhance(node);
      }
      if (removed) schedule();
    });
    const onFocusIn = () => schedule();
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    enhance(root);
    return () => {
      observer.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      root.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      menus.forEach((state, menu) => restore(menu, state));
    };
  }, []);
};
