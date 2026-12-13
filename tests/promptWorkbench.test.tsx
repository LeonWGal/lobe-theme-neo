import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import '@/locales/config';
import PromptWorkbench from '@/features/PromptWorkbench';
import { collectWorkspace } from '@/features/Workspace/native';
import { DEFAULT_SETTING, useAppStore } from '@/store';

function buildRealisticDom() {
  document.body.innerHTML = `
    <div id="tab_txt2img">
      <div id="txt2img_toprow">
        <div id="txt2img_prompt_container">
          <div id="txt2img_prompt_row"><textarea></textarea></div>
          <div id="txt2img_tools"></div>
          <div id="txt2img_styles_row"></div>
          <div class="gradio-row">
            <div class="gradio-column">
              <div id="txt2img_tipo_accordion-checkbox" class="hide"><input type="checkbox" /></div>
              <div id="txt2img_tipo_accordion" class="gradio-accordion input-accordion">
                <button type="button" class="label-wrap">
                  <span>
                    <input type="checkbox" id="txt2img_tipo_accordion-visible-checkbox" class="input-accordion-checkbox" />
                    TIPO
                  </span>
                  <span class="icon">▼</span>
                </button>
                <div style="display: none;">
                  <div class="tipo-body">TIPO controls</div>
                </div>
              </div>
            </div>
          </div>
          <div id="sddp-dynamic-prompting">
            <div class="gradio-accordion">
              <button type="button" class="label-wrap"><span>Dynamic Prompts</span></button>
              <div style="display: none;">
                <div id="sddp-dynamic-prompts-enabled"><input type="checkbox" /></div>
              </div>
            </div>
          </div>
        </div>
        <div id="txt2img_actions_column">
          <div id="txt2img_generate_box"><button id="txt2img_generate">Generate</button></div>
        </div>
      </div>
      <div id="txt2img_settings">
        <div id="txt2img_script_container">
          <div id="txt2img_booru_gacha" class="gradio-accordion booru-gacha-main">
            <button type="button" class="label-wrap"><span>Booru Tags Gacha</span></button>
            <div style="display: none;">
              <div class="gacha-preview-gallery-row">Gallery & Preview</div>
            </div>
          </div>
          <div id="txt2img_booru_gacha_lite-checkbox" class="hide"><input type="checkbox" /></div>
          <div id="txt2img_booru_gacha_lite" class="gradio-accordion input-accordion booru-gacha-lite">
            <button type="button" class="label-wrap">
              <span>
                <input type="checkbox" id="txt2img_booru_gacha_lite-visible-checkbox" class="input-accordion-checkbox" />
                Booru Tags Lite
              </span>
            </button>
            <div style="display: none;">Lite Auto-Gacha settings & placeholders</div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Wire Svelte-like accordion toggling + InputAccordion link behavior.
  for (const acc of document.querySelectorAll<HTMLElement>('.gradio-accordion')) {
    const wrap = acc.querySelector<HTMLElement>(':scope > .label-wrap');
    const body = wrap?.nextElementSibling as HTMLElement | null;
    if (!wrap || !body) continue;
    let linked = true;
    const vis = acc.querySelector<HTMLInputElement>('.input-accordion-checkbox');
    const backing = acc.id ? document.querySelector<HTMLInputElement>(`#${acc.id}-checkbox input`) : null;

    wrap.addEventListener('click', () => {
      const nextOpen = !wrap.classList.contains('open');
      wrap.classList.toggle('open', nextOpen);
      body.style.display = nextOpen ? 'block' : 'none';
      if (acc.classList.contains('input-accordion') && linked && vis) {
        vis.checked = nextOpen;
        if (backing) backing.checked = nextOpen;
      }
    });

    if (vis) {
      vis.addEventListener('click', (e) => {
        linked = false;
        e.stopPropagation();
      });
      vis.addEventListener('input', () => {
        if (backing) backing.checked = vis.checked;
      });
    }
  }
}

describe('PromptWorkbench capsules and TIPO opening', () => {
  const initialSetting = useAppStore.getState().setting;

  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    useAppStore.setState({ setting: initialSetting });
  });

  it('separates built-in tools from extensions and opens TIPO body on capsule click even when previously folded', () => {
    useAppStore.setState({ setting: { ...DEFAULT_SETTING, i18n: 'en_US' } });
    buildRealisticDom();

    // Simulate single-accordion mode having previously folded TIPO while wrap stayed marked open.
    const tipoAcc = document.getElementById('txt2img_tipo_accordion')!;
    tipoAcc.classList.add('lobe-folded');
    const tipoWrap = tipoAcc.querySelector<HTMLElement>('.label-wrap')!;
    tipoWrap.classList.add('open');

    const view = render(<PromptWorkbench />);

    const builtInGroup = screen.getByRole('group', { name: 'Built-in' });
    const extensionsGroup = screen.getByRole('group', { name: 'Extensions' });
    expect(builtInGroup.textContent).toContain('Styles');
    expect(builtInGroup.textContent).toContain('Tag Picker');
    expect(builtInGroup.textContent).not.toContain('TIPO');
    expect(extensionsGroup.textContent).toContain('Dynamic Prompts');
    expect(extensionsGroup.textContent).toContain('TIPO');
    expect(extensionsGroup.textContent).toContain('Booru Tags Lite');

    // Full Booru Tags Gacha stays in Parameters (#txt2img_settings); Lite moves into Workbench.
    expect(document.querySelector('#txt2img_settings #txt2img_booru_gacha')).toBeTruthy();
    expect(document.querySelector('.lobe-workbench-stage #txt2img_booru_gacha')).toBeNull();
    expect(document.querySelector('#txt2img_settings #txt2img_booru_gacha_lite')).toBeNull();
    expect(document.querySelector('.lobe-workbench-stage #txt2img_booru_gacha_lite')).toBeTruthy();

    const tipoButton = screen.getByRole('button', { name: /tipo$/i });
    fireEvent.click(tipoButton);

    expect(tipoButton.getAttribute('aria-expanded')).toBe('true');
    expect(tipoAcc.classList.contains('lobe-folded')).toBe(false);
    expect(tipoWrap.classList.contains('open')).toBe(true);
    const tipoBody = tipoWrap.nextElementSibling as HTMLElement;
    expect(tipoBody.style.display).toBe('block');
    // Expanding the TIPO capsule never flips its enabled checkbox on its own.
    const tipoVis = document.getElementById('txt2img_tipo_accordion-visible-checkbox') as HTMLInputElement;
    expect(tipoVis.checked).toBe(false);

    // Every built-in and extension capsule toggles open properly.
    const pickerButton = screen.getByRole('button', { name: /tag picker/i });
    fireEvent.click(pickerButton);
    expect(pickerButton.getAttribute('aria-expanded')).toBe('true');
    expect(tipoButton.getAttribute('aria-expanded')).toBe('false');

    const liteButton = screen.getByRole('button', { name: /booru tags lite/i });
    fireEvent.click(liteButton);
    expect(liteButton.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('#txt2img_booru_gacha_lite .label-wrap')?.classList.contains('open')).toBe(true);
    const liteVis = document.getElementById('txt2img_booru_gacha_lite-visible-checkbox') as HTMLInputElement;
    expect(liteVis.checked).toBe(false);

    view.unmount();
  });

  it('toggles extension enabled state directly from capsule switch without expanding the panel', () => {
    useAppStore.setState({ setting: { ...DEFAULT_SETTING, i18n: 'en_US' } });
    buildRealisticDom();

    const view = render(<PromptWorkbench />);

    const tipoMain = screen.getByRole('button', { name: /^tipo$/i });
    const tipoSwitch = screen.getByRole('switch', { name: 'Toggle TIPO' });
    const tipoVis = document.getElementById('txt2img_tipo_accordion-visible-checkbox') as HTMLInputElement;
    const tipoBacking = document.querySelector<HTMLInputElement>('#txt2img_tipo_accordion-checkbox input')!;

    expect(tipoMain.getAttribute('aria-expanded')).toBe('false');
    expect(tipoSwitch.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(tipoSwitch);
    expect(tipoVis.checked).toBe(true);
    expect(tipoBacking.checked).toBe(true);
    expect(tipoSwitch.getAttribute('aria-checked')).toBe('true');
    // Clicking the switch did NOT expand the TIPO capsule panel.
    expect(tipoMain.getAttribute('aria-expanded')).toBe('false');

    const dynSwitch = screen.getByRole('switch', { name: 'Toggle Dynamic Prompts' });
    const dynBox = document.querySelector<HTMLInputElement>('#sddp-dynamic-prompts-enabled input')!;
    fireEvent.click(dynSwitch);
    expect(dynBox.checked).toBe(true);
    expect(dynSwitch.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('button', { name: /dynamic prompts/i }).getAttribute('aria-expanded')).toBe('false');

    const liteSwitch = screen.getByRole('switch', { name: 'Toggle Booru Tags Lite' });
    const liteVis = document.getElementById('txt2img_booru_gacha_lite-visible-checkbox') as HTMLInputElement;
    const liteBacking = document.querySelector<HTMLInputElement>('#txt2img_booru_gacha_lite-checkbox input')!;
    fireEvent.click(liteSwitch);
    expect(liteVis.checked).toBe(true);
    expect(liteBacking.checked).toBe(true);
    expect(liteSwitch.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('button', { name: /booru tags lite/i }).getAttribute('aria-expanded')).toBe('false');

    // Also verifies Workspace prompt discovery ignores Workbench rows.
    const tab = document.getElementById('tab_txt2img')!;
    const catalog = collectWorkspace(tab, 'txt2img');
    expect(catalog.prompts.every((item) => !item.elements.some((el) => el.classList.contains('lobe-workbench-bottom')))).toBe(true);

    view.unmount();
  });

  it('opens persisted open TIPO state automatically when Workbench mounts asynchronously', () => {
    useAppStore.setState({ setting: { ...DEFAULT_SETTING, i18n: 'en_US' } });
    localStorage.setItem('lobe-prompt-workbench:txt2img', JSON.stringify({ open: { tipo: true } }));
    buildRealisticDom();

    const view = render(<PromptWorkbench />);

    const tipoAcc = document.getElementById('txt2img_tipo_accordion')!;
    const tipoWrap = tipoAcc.querySelector<HTMLElement>('.label-wrap')!;
    const tipoBody = tipoWrap.nextElementSibling as HTMLElement;
    expect(tipoWrap.classList.contains('open')).toBe(true);
    expect(tipoBody.style.display).toBe('block');

    view.unmount();
  });
});
