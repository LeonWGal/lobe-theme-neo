import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useDropdownMenus } from '@/hooks/useDropdownMenus';

describe('native Gradio dropdown integration', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('positions native menus and restores their styles on unmount', () => {
    document.body.innerHTML =
      '<div class="gradio-dropdown"><div class="wrap hide"></div><div class="wrap"><div class="wrap-inner"><input role="listbox"></div><ul class="options" role="listbox"><li>Model</li></ul></div></div><div role="listbox" id="foreign"></div>';
    const wrap = document.querySelector('.wrap-inner')!.parentElement!;
    vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue({
      bottom: 140,
      left: 30,
      top: 100,
      width: 280,
    } as DOMRect);
    const menu = document.querySelector<HTMLUListElement>('ul.options')!;
    menu.style.setProperty('--lobe-menu-left', 'old', 'important');
    const previousPriority = menu.style.getPropertyPriority('--lobe-menu-left');
    const hook = renderHook(useDropdownMenus);
    expect(menu.dataset.lobeMenu).toBe('true');
    expect(document.querySelector('input')?.hasAttribute('data-lobe-menu')).toBe(false);
    expect(menu.style.getPropertyValue('--lobe-menu-width')).toBe('280px');
    expect(menu.style.getPropertyValue('--lobe-menu-top')).toBe('144px');
    expect(document.querySelector('#foreign')?.hasAttribute('data-lobe-menu')).toBe(false);
    hook.unmount();
    expect(menu.dataset.lobeMenu).toBeUndefined();
    expect(menu.style.getPropertyValue('--lobe-menu-left')).toBe('old');
    expect(menu.style.getPropertyPriority('--lobe-menu-left')).toBe(previousPriority);
    expect(menu.style.getPropertyValue('--lobe-menu-width')).toBe('');
  });

  it('positions dropdown menus inside _script_container extensions', () => {
    document.body.innerHTML =
      '<div id="txt2img_script_container"><div class="gradio-dropdown"><div class="wrap"><div class="wrap-inner"><input role="listbox"></div><ul class="options" role="listbox"><li>None</li></ul></div></div></div>';
    const wrap = document.querySelector<HTMLElement>('.wrap')!;
    vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue({
      bottom: 240,
      left: 48,
      top: 204,
      width: 320,
    } as DOMRect);
    const menu = document.querySelector<HTMLUListElement>('ul.options')!;
    const hook = renderHook(useDropdownMenus);
    expect(menu.dataset.lobeMenu).toBe('true');
    expect(menu.style.getPropertyValue('--lobe-menu-left')).toBe('48px');
    expect(menu.style.getPropertyValue('--lobe-menu-top')).toBe('244px');
    expect(menu.style.getPropertyValue('--lobe-menu-width')).toBe('320px');
    hook.unmount();
  });

  it('compensates fixed coordinates when an ancestor creates a containing block', () => {
    const previousHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    try {
      document.body.innerHTML =
        '<div id="cb" style="transform: translateY(-3px)"><div class="gradio-dropdown"><div class="wrap"><div class="wrap-inner"><input role="listbox"></div><ul class="options" role="listbox"><li>Latent</li></ul></div></div></div>';
      const cb = document.querySelector<HTMLElement>('#cb')!;
      const wrap = document.querySelector<HTMLElement>('.wrap')!;
      const menu = document.querySelector<HTMLUListElement>('ul.options')!;

      vi.spyOn(cb, 'getBoundingClientRect').mockReturnValue({
        bottom: 500,
        left: 20,
        top: 100,
        width: 400,
      } as DOMRect);
      vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue({
        bottom: 180,
        left: 50,
        top: 144,
        width: 260,
      } as DOMRect);

      const hook = renderHook(useDropdownMenus);
      expect(menu.style.getPropertyValue('--lobe-menu-left')).toBe('30px');
      expect(menu.style.getPropertyValue('--lobe-menu-top')).toBe('84px');
      expect(menu.style.getPropertyValue('--lobe-menu-bottom')).toBe('auto');
      hook.unmount();
    } finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: previousHeight });
    }
  });

  it('compensates bottom offset when opening upward inside a containing block', () => {
    const previousHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    try {
      document.body.innerHTML =
        '<div id="cb" style="transform: translateY(-3px)"><div class="gradio-dropdown"><div class="wrap"><div class="wrap-inner"><input role="listbox"></div><ul class="options" role="listbox"><li>Latent</li></ul></div></div></div>';
      const cb = document.querySelector<HTMLElement>('#cb')!;
      const wrap = document.querySelector<HTMLElement>('.wrap')!;
      const menu = document.querySelector<HTMLUListElement>('ul.options')!;

      vi.spyOn(cb, 'getBoundingClientRect').mockReturnValue({
        bottom: 880,
        left: 20,
        top: 400,
        width: 400,
      } as DOMRect);
      vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue({
        bottom: 860,
        left: 50,
        top: 824,
        width: 260,
      } as DOMRect);

      const hook = renderHook(useDropdownMenus);
      expect(menu.style.getPropertyValue('--lobe-menu-top')).toBe('auto');
      // viewport bottom = 900 - 824 + 4 = 80; relative to cb.bottom (880): 80 + 880 - 900 = 60
      expect(menu.style.getPropertyValue('--lobe-menu-bottom')).toBe('60px');
      expect(menu.style.getPropertyValue('--lobe-menu-left')).toBe('30px');
      hook.unmount();
    } finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: previousHeight });
    }
  });

  it('releases accordion reveal transform after animation and keeps data-lobe-menu specificity', () => {
    const motionSrc = readFileSync(resolve(process.cwd(), 'src/styles/motion.ts'), 'utf8');
    expect(motionSrc).toMatch(/animation:\s*lobe-accordion-reveal[^;]*\bbackwards;/);
    expect(motionSrc).not.toMatch(/animation:\s*lobe-accordion-reveal[^;]*\bboth;/);

    const optionsSrc = readFileSync(resolve(process.cwd(), 'src/styles/components/options.ts'), 'utf8');
    expect(optionsSrc).toContain(".gradio-dropdown ul.options[data-lobe-menu='true']");
    expect(optionsSrc).not.toContain(":not([id$='_script_container'] *)");
  });
});
