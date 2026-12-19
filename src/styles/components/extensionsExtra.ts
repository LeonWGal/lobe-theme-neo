import { Theme, css } from 'antd-style';

/** Extra extension skins for Forge Neo installs */
export default (token: Theme) => css`
  /* —— sd-dynamic-prompts —— */
  #sddp-dynamic-prompting {
    margin-block: 8px;

    .gradio-group,
    .gr-group {
      border: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      padding: 0 !important;
    }

    .gradio-accordion,
    details.accordion {
      margin: 6px 0 !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: var(--lobe-surface, ${token.colorBgContainer}) !important;
      box-shadow: none !important;
      transition: border-color 0.18s ease !important;
    }

    .sddp-sub-accordion {
      padding: 8px 12px !important;
      background: ${token.colorBgContainer} !important;

      &:hover {
        border-color: ${token.colorBorder} !important;
      }

      > .label-wrap {
        padding: 2px 0 !important;

        &.open {
          padding-bottom: 8px !important;
          margin-bottom: 10px !important;
          border-bottom: 1px dashed var(--lobe-border, ${token.colorBorderSecondary}) !important;
        }

        > span:not(.icon) {
          font-size: 13px !important;
          font-weight: 600 !important;
          color: var(--lobe-text, ${token.colorText}) !important;
        }
      }
    }

    .sddp-nested-accordion {
      background: ${token.colorFillQuaternary} !important;
      margin-top: 8px !important;
    }

    .sddp-toggle-row {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 8px 18px !important;
      padding: 4px 2px !important;

      > .gradio-checkbox,
      > label {
        flex: 0 1 auto !important;
        width: auto !important;
        min-width: 0 !important;
        padding: 2px 0 !important;
        border: 0 !important;
        background: transparent !important;
      }
    }

    .sddp-grid-2 {
      display: grid !important;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)) !important;
      gap: 10px !important;
      align-items: start !important;
    }

    .sddp-card {
      margin: 6px 0 !important;
      padding: 10px 12px !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 8px !important;
    }

    .sddp-warning {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 6px 0;
      padding: 10px 12px;
      border: 1px solid ${token.colorWarningBorder};
      border-radius: var(--lobe-radius, ${token.borderRadius}px);
      background: ${token.colorWarningBg};
      color: ${token.colorWarningText} !important;
      font-size: 12px;
      line-height: 1.45;
    }

    .sddp-info {
      display: block;
      margin: 2px 0 6px;
      padding: 8px 12px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius, ${token.borderRadius}px);
      background: ${token.colorFillQuaternary};
      color: var(--lobe-text-muted, ${token.colorTextSecondary}) !important;
      font-size: 12px;
      line-height: 1.45;

      strong {
        color: var(--lobe-text, ${token.colorText});
        font-weight: 600;
      }
    }

    .codeblock,
    .codeblock textarea {
      font-family: ${token.fontFamilyCode} !important;
    }
  }

  #sddp-dynamic-prompting .sddp-help,
  #tab_sddp-wildcard-manager .sddp-help {
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--lobe-text, ${token.colorText});

    .sddp-help-links {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .sddp-help-link {
      display: inline-flex;
      align-items: center;
      height: 26px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      background: var(--lobe-field, ${token.colorFillTertiary});
      color: var(--lobe-accent-text, ${token.colorLink}) !important;
      font-size: 12px;
      font-weight: 500;
      text-decoration: none !important;
      transition:
        border-color 0.15s ease,
        background-color 0.15s ease;

      &:hover {
        border-color: ${token.colorPrimary};
        background: ${token.colorFillSecondary};
      }
    }

    .sddp-help-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 8px;
    }

    .sddp-help-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius, ${token.borderRadius}px);
      background: ${token.colorFillQuaternary};
    }

    .sddp-help-card-wide {
      grid-column: 1 / -1;
    }

    .sddp-help-card-title {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--lobe-text, ${token.colorText});
    }

    .sddp-help-desc {
      margin: 0;
      font-size: 12px;
      color: var(--lobe-text-muted, ${token.colorTextSecondary});
      line-height: 1.45;
    }

    .sddp-help-examples {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .sddp-help-example {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      color: var(--lobe-text-muted, ${token.colorTextSecondary});
    }

    .sddp-help-code {
      display: inline-block;
      padding: 2px 7px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px);
      background: var(--lobe-field, ${token.colorFillTertiary});
      color: var(--lobe-text, ${token.colorText});
      font-family: var(--lobe-font-family-code, ${token.fontFamilyCode});
      font-size: 11.5px;
      cursor: pointer;
      user-select: all;
      transition:
        border-color 0.15s ease,
        background-color 0.15s ease,
        color 0.15s ease;

      &:hover {
        border-color: ${token.colorPrimary};
      }

      &.is-copied {
        border-color: ${token.colorSuccess};
        background: ${token.colorSuccessBg};
        color: var(--lobe-success-text, ${token.colorSuccessText});
      }
    }

    .sddp-help-path {
      display: inline-block;
      padding: 1px 6px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px);
      background: var(--lobe-field, ${token.colorFillTertiary});
      font-family: var(--lobe-font-family-code, ${token.fontFamilyCode});
      font-size: 11.5px;
      word-break: break-all;
      color: var(--lobe-text, ${token.colorText});
    }

    .sddp-code-block {
      margin: 0;
      padding: 8px 10px;
      overflow-x: auto;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px);
      background: var(--lobe-field, ${token.colorFillTertiary});
      font-family: var(--lobe-font-family-code, ${token.fontFamilyCode});
      font-size: 11.5px;
      line-height: 1.45;
      color: var(--lobe-text, ${token.colorText});

      code {
        padding: 0;
        border: 0;
        background: transparent;
        font-family: inherit;
        font-size: inherit;
      }
    }

    .sddp-output-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;

      > span {
        display: inline-block;
        padding: 2px 8px;
        border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px);
        border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
        background: var(--lobe-surface, ${token.colorBgContainer});
        font-size: 11.5px;
        color: var(--lobe-text, ${token.colorText});
      }
    }

    .sddp-help-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
    }

    .sddp-help-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .sddp-chip {
      display: inline-flex;
      align-items: center;
      height: 22px;
      padding: 0 8px;
      border-radius: 999px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      background: ${token.colorFillQuaternary};
      color: var(--lobe-text-muted, ${token.colorTextSecondary});
      font-size: 11px;
      font-weight: 500;
    }

    .sddp-help-note {
      font-size: 11.5px;
      color: var(--lobe-text-muted, ${token.colorTextSecondary});
    }

    .sddp-wm-steps {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12px;
      color: var(--lobe-text-muted, ${token.colorTextSecondary});

      strong {
        color: var(--lobe-text, ${token.colorText});
      }
    }
  }

  #tab_sddp-wildcard-manager {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .sddp-wm-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius, ${token.borderRadius}px);
      background: var(--lobe-surface, ${token.colorBgContainer});
    }

    .sddp-wm-title-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .sddp-wm-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--lobe-text, ${token.colorText});
    }

    .sddp-wm-badge {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 10px;
      border-radius: 999px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      background: var(--lobe-field, ${token.colorFillTertiary});
      color: var(--lobe-text-muted, ${token.colorTextSecondary});
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
    }

    .sddp-wm-layout {
      gap: 12px !important;
      align-items: stretch !important;
    }

    .sddp-wm-sidebar,
    .sddp-wm-editor-pane {
      padding: 12px !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: var(--lobe-surface, ${token.colorBgContainer}) !important;
      gap: 10px !important;
    }

    .sddp-wm-search {
      padding: 0 !important;
      border: 0 !important;
      background: transparent !important;
    }

    #sddp-wildcard-tree {
      overflow: auto;
      min-height: 240px;
      max-height: 54vh;
      padding: 6px;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary});
      border-radius: var(--lobe-radius, ${token.borderRadius}px);
      background: ${token.colorBgLayout};
      font-size: 13px;

      .sddp-tree-empty {
        padding: 28px 14px;
        text-align: center;
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--lobe-text-muted, ${token.colorTextSecondary});
      }

      .tree-leaf {
        position: relative;
        margin: 1px 0;
      }

      .tree-leaf-content {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 5px 8px;
        border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px);
        border: 1px solid transparent;
        cursor: pointer;
        user-select: none;
        transition:
          background-color 120ms ease,
          border-color 120ms ease,
          color 120ms ease;

        &:hover {
          background: var(--lobe-field, ${token.colorFillTertiary});
        }

        &.is-folder > .tree-leaf-text {
          font-weight: 500;
        }

        &.is-selected {
          background: ${token.colorPrimaryBg};
          border-color: ${token.colorPrimaryBorder};

          > .tree-leaf-text {
            color: var(--lobe-accent-text, ${token.colorPrimary});
            font-weight: 600;
          }
        }
      }

      .tree-expando {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 18px;
        width: 18px;
        height: 18px;
        border-radius: 4px;
        background: ${token.colorFillTertiary};
        color: var(--lobe-text-muted, ${token.colorTextSecondary});
        cursor: pointer;
        transition: background-color 120ms ease;

        &::before {
          content: '';
          display: block;
          width: 5px;
          height: 5px;
          border-right: 1.5px solid currentColor;
          border-bottom: 1.5px solid currentColor;
          transform: translateX(-1px) rotate(-45deg);
          transition: transform 140ms ease;
        }

        &.expanded::before {
          transform: translateY(-1px) rotate(45deg);
        }

        &.hidden {
          visibility: hidden;
        }
      }

      .tree-leaf-text {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--lobe-text, ${token.colorText});
      }

      .tree-child-leaves {
        margin-left: 9px;
        padding-left: 9px;
        border-left: 1px solid var(--lobe-border, ${token.colorBorderSecondary});

        &.hidden {
          display: none;
        }
      }
    }

    .sddp-sub-accordion {
      margin: 2px 0 !important;
      padding: 8px 10px !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
      box-shadow: none !important;
    }

    .sddp-wm-action-row {
      gap: 8px !important;
    }

    .sddp-wm-danger-btn {
      border-color: ${token.colorErrorBorder} !important;
      color: var(--lobe-error-text, ${token.colorErrorText}) !important;
      background: var(--lobe-error-surface, ${token.colorErrorBg}) !important;

      &:hover:not(:disabled) {
        border-color: ${token.colorError} !important;
        opacity: 0.92;
      }
    }

    .sddp-wm-editor-header {
      align-items: flex-end !important;
      gap: 10px !important;
    }

    #sddp-wildcard-file-name textarea,
    #sddp-wildcard-file-name input {
      font-family: var(--lobe-font-family-code, ${token.fontFamilyCode}) !important;
      font-size: 13px !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
    }

    #sddp-wildcard-file-editor textarea {
      font-family: var(--lobe-font-family-code, ${token.fontFamilyCode}) !important;
      font-size: 13px !important;
      line-height: 1.55 !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
    }

    #sddp-wildcard-search textarea,
    #sddp-wildcard-search input {
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
    }
  }

  /* —— z-tipo-extension —— */
  #txt2img_tipo_accordion,
  #img2img_tipo_accordion {
    margin-block: var(--spacing-lg, 12px);

    &.input-accordion .label-wrap.open {
      margin-bottom: 8px;
      padding-bottom: 8px;
    }
  }

  /* —— ADetailer Ultimate —— */
  [id*='_adetailer_ad_main_accordion'] {
    position: relative !important;

    .ad-version-overlay {
      position: absolute !important;
      top: 15px !important;
      right: 48px !important;
      left: auto !important;
      width: fit-content !important;
      max-width: 480px !important;
      z-index: 5 !important;
      pointer-events: none !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      background: transparent !important;

      p {
        margin: 0 !important;
        padding: 0 !important;
        font-size: 11px !important;
        color: ${token.colorTextSecondary} !important;
        opacity: 0.85 !important;
        white-space: nowrap !important;
        text-align: right !important;
      }

      .ad-guide-open {
        pointer-events: auto !important;
        cursor: pointer !important;
        font-weight: 600 !important;
        color: var(--lobe-accent-text) !important;
        text-decoration: none !important;
        white-space: nowrap !important;

        &:hover {
          color: var(--lobe-accent-text) !important;
          text-decoration: underline !important;
        }
      }
    }

    .ad-tab-count-pill {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      min-width: 20px !important;
      height: 20px !important;
      margin-left: 0 !important;
      padding: 0 7px !important;
      border-radius: ${token.borderRadiusSM}px !important;
      background: ${token.colorSuccess} !important;
      color: var(--lobe-success-contrast) !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      line-height: 20px !important;
      box-shadow: none !important;
    }

    .gradio-group,
    .gr-group {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      padding: 0 !important;
    }

    .gradio-accordion {
      margin: 8px 0 !important;
      padding: 12px 14px !important;
      border: 1px solid ${token.colorBorderSecondary} !important;
      border-radius: ${token.borderRadius}px !important;
      background: ${token.colorBgContainer} !important;
      box-shadow: none !important;
      transition: border-color 0.2s ease !important;

      &:hover {
        border-color: ${token.colorPrimary} !important;
      }

      .label-wrap {
        padding: 2px 0 !important;
        transition: padding 0.2s ease !important;

        &.open {
          padding-bottom: 10px !important;
          margin-bottom: 10px !important;
          border-bottom: 1px dashed ${token.colorBorderSecondary} !important;
        }

        > span:not(.icon) {
          font-size: 13px !important;
          font-weight: 600 !important;
          color: ${token.colorText} !important;
        }
      }
    }

    button.gradio-button {
      height: var(--button-lg-tool-height, 36px) !important;
      min-height: var(--button-lg-tool-height, 36px) !important;
      max-height: var(--button-lg-tool-height, 36px) !important;
      border-radius: ${token.borderRadiusSM}px !important;
      border: 1px solid ${token.colorBorderSecondary} !important;
      background: ${token.colorFillTertiary} !important;
      color: ${token.colorText} !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      padding: 0 12px !important;
      white-space: nowrap !important;
      transition: all 0.15s ease !important;

      &:hover:not(:disabled) {
        background: ${token.colorFillSecondary} !important;
        border-color: ${token.colorPrimary} !important;
        color: var(--lobe-accent-text) !important;
      }
    }

    button[id*='adetailer_ad_preview_btn'],
    button[id*='adetailer_ad_apply_btn'] {
      background: ${token.colorPrimary} !important;
      border-color: ${token.colorPrimary} !important;
      color: var(--lobe-primary-contrast, #ffffff) !important;
      font-weight: 600 !important;

      &:hover:not(:disabled) {
        background: ${token.colorPrimaryHover} !important;
        border-color: ${token.colorPrimary} !important;
        color: var(--lobe-primary-contrast, #ffffff) !important;
      }
    }

    button[id*='adetailer_ad_preset_delete']:hover:not(:disabled),
    button[id*='adetailer_ad_preset_reset']:hover:not(:disabled) {
      border-color: ${token.colorError} !important;
      color: ${token.colorError} !important;
    }

    .ad-preset-save-row {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      margin-top: 8px !important;

      .block.gradio-checkbox {
        margin: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
      }
    }

    .ad-tab-clipboard-row {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      margin-top: 8px !important;
    }

    .ad-preview-status {
      padding: 6px 14px !important;
      border-left: 3px solid ${token.colorWarning} !important;
      border-radius: ${token.borderRadiusSM}px !important;
      background: ${token.colorWarningBg} !important;

      p {
        color: ${token.colorWarningText} !important;
        font-size: 12px !important;
      }
    }

    .ad-section-label,
    .ad-section-label p {
      margin: 8px 0 4px 0 !important;
      padding: 0 !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.05em !important;
      color: ${token.colorTextSecondary} !important;
    }

    .ad-preset-preview {
      margin: 6px 0 !important;
      padding: 8px 12px !important;
      font-size: 12px !important;
      border-left: 3px solid ${token.colorPrimary} !important;
      background: ${token.colorFillQuaternary} !important;
      border-radius: ${token.borderRadiusSM}px !important;
      color: ${token.colorTextSecondary} !important;

      code {
        background: ${token.colorFillTertiary} !important;
        color: ${token.colorText} !important;
      }
    }

    .ad-cn-row {
      background: ${token.colorFillQuaternary} !important;
      border: 1px solid ${token.colorBorderSecondary} !important;
      border-radius: ${token.borderRadius}px !important;
      padding: 12px 14px !important;
      gap: 16px !important;
    }
  }

  /* —— z-tipo-extension (Lobe Workbench & settings skin) —— */
  [id$='_tipo_accordion'] {
    margin: 0 !important;
    border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
    border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
    background: var(--lobe-surface, ${token.colorBgContainer}) !important;

    .gradio-row,
    .gradio-column {
      gap: 8px !important;
      min-width: 0 !important;
    }

    .gradio-group {
      padding: 8px 10px !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
    }

    .gradio-radio .wrap {
      display: flex !important;
      flex-wrap: wrap !important;
      gap: 4px !important;
    }

    .gradio-radio label {
      padding: 4px 9px !important;
      font-size: 12px !important;
      border-radius: ${token.borderRadiusSM}px !important;
    }

    .prose,
    .gradio-markdown {
      font-size: 12px !important;
      line-height: 1.45 !important;
      color: ${token.colorTextDescription} !important;
      margin: 2px 0 !important;
    }

    .gradio-html:empty {
      display: none !important;
    }

    .gradio-accordion,
    details.accordion {
      margin: 4px 0 !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
    }

    button.primary {
      border-radius: ${token.borderRadius}px !important;
    }
  }

  /* —— booru-tags-gacha (Parameters Booru Tags Gacha & Workbench Booru Tags Lite) —— */
  .booru-gacha-main,
  .booru-gacha-lite,
  .booru-gacha-container {
    margin: 0 !important;
    color: var(--lobe-text, ${token.colorText}) !important;
    container-type: inline-size;

    .gradio-group {
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
      padding: 8px 10px !important;
    }

    .gradio-row,
    .gradio-column {
      gap: 6px !important;
      min-width: 0 !important;
    }

    .gradio-accordion,
    details.accordion {
      margin: 4px 0 !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: ${token.colorFillQuaternary} !important;
    }

    button.gradio-button {
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px) !important;
      min-height: 32px !important;
      box-shadow: none !important;
    }

    button.primary {
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px) !important;
    }

    input[type='number'] {
      font-variant-numeric: tabular-nums !important;
    }

    .gacha-auto-hint,
    .gacha-status-bar,
    .gacha-stats-banner,
    .gacha-tag-chips-wrap {
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: var(--lobe-field, ${token.colorFillQuaternary}) !important;
      color: var(--lobe-text, ${token.colorText}) !important;
      box-shadow: none !important;
    }

    .gacha-auto-hint {
      padding: 8px 10px !important;
      font-size: 12px !important;
      line-height: 1.45 !important;
      color: var(--lobe-text-muted, ${token.colorTextSecondary}) !important;

      code {
        padding: 1px 5px !important;
        border-radius: ${token.borderRadiusSM}px !important;
        border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
        background: var(--lobe-surface, ${token.colorBgContainer}) !important;
        color: var(--lobe-accent-text, ${token.colorPrimaryText}) !important;
        font-family: ${token.fontFamilyCode} !important;
        font-size: 11.5px !important;
      }
    }

    .gacha-meta-pill {
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: 9999px !important;
      background: var(--lobe-surface, ${token.colorBgContainer}) !important;
      color: var(--lobe-text-muted, ${token.colorTextSecondary}) !important;
      font-variant-numeric: tabular-nums !important;
    }

    .gacha-post-link {
      color: var(--lobe-accent-text, ${token.colorLink}) !important;
    }

    .gacha-actions-panel,
    .gacha-autogacha-controls-row,
    .gacha-placeholder-bar,
    .gacha-lite-config-row,
    .gacha-lite-tags-row,
    .gacha-lite-auto-row {
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: var(--lobe-field, ${token.colorFillQuaternary}) !important;
      padding: 8px !important;
    }

    .gacha-chip,
    .gacha-tag-chip {
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px) !important;
      font-size: 11.5px !important;
      transition:
        border-color 0.15s ease,
        background-color 0.15s ease,
        transform 0.1s ease !important;
    }

    .gacha-preview-image,
    [id^='booru_gacha_gallery_'] {
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      border-radius: var(--lobe-radius, ${token.borderRadius}px) !important;
      background: var(--lobe-field, ${token.colorBgElevated}) !important;
      height: 300px !important;
      min-height: 300px !important;
      max-height: 300px !important;
    }

    [id^='booru_gacha_gallery_'] .thumbnail-item,
    [id^='booru_gacha_gallery_'] .gallery-item,
    [id^='booru_gacha_gallery_'] button.thumbnail-item,
    [id^='booru_gacha_gallery_'] button {
      border-radius: var(--lobe-radius-sm, ${token.borderRadiusSM}px) !important;
      border: 1px solid var(--lobe-border, ${token.colorBorderSecondary}) !important;
      background: var(--lobe-surface, ${token.colorBgContainer}) !important;

      &:hover {
        border-color: var(--lobe-accent-text, ${token.colorPrimary}) !important;
        box-shadow: 0 4px 12px rgb(0 0 0 / 16%) !important;
      }

      &.selected {
        border: 2px solid var(--lobe-accent-text, ${token.colorPrimary}) !important;
        box-shadow: 0 0 0 2px ${token.colorPrimaryBg} !important;
      }
    }

    .gradio-tabs > .tab-nav {
      margin-bottom: 6px !important;
      gap: 4px !important;
    }

    @container (max-width: 560px) {
      .gacha-preview-gallery-row {
        flex-direction: column !important;
      }

      .gacha-preview-col,
      .gacha-gallery-col {
        width: 100% !important;
        min-width: 0 !important;
      }

      .gacha-preview-image,
      [id^='booru_gacha_gallery_'] {
        height: 230px !important;
        min-height: 230px !important;
        max-height: 230px !important;
      }
    }
  }

  #txt2img_script_container .gradio-accordion button.primary,
  #img2img_script_container .gradio-accordion button.primary {
    border-radius: ${token.borderRadius}px !important;
  }
`;
