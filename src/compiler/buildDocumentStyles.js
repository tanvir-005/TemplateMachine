import baseDocumentCss from '@/templates/document.css?raw'
import { sanitizeDocumentSettings } from '@/features/document/documentSlice'
import { escapeHtml } from '@/compiler/renderLatex'

const FONT_SCALE = {
  small: { body: '8.2pt', code: '7.1pt' },
  medium: { body: '9.2pt', code: '7.9pt' },
  large: { body: '10.2pt', code: '8.8pt' },
}

const MARGIN_SCALE = {
  standard: { y: '16mm', x: '14mm' },
  compact: { y: '10mm', x: '9mm' },
}

export function buildDocumentStyles(rawSettings, notebookTitle = '') {
  const settings = sanitizeDocumentSettings(rawSettings)
  const fonts = FONT_SCALE[settings.fontSize]
  const margins = MARGIN_SCALE[settings.margin]
  const pageRuleSize = `A4 ${settings.orientation}`
  const safeTitle = escapeHtml(notebookTitle?.trim() || 'Competitive Programming Reference').replace(
    /["\\]/g,
    '',
  )

  const pageNumberRules = settings.pageNumbers
    ? `
      @page {
        @bottom-left {
          content: "${safeTitle}";
          font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
          font-size: 7.5pt;
          color: #6b7280;
        }
        @bottom-right {
          content: "Page " counter(page) " of " counter(pages);
          font-family: "Inter", ui-sans-serif, system-ui, sans-serif;
          font-size: 7.5pt;
          font-weight: 500;
          color: #374151;
        }
      }
      @page cover {
        @bottom-left { content: none; }
        @bottom-right { content: none; }
      }
    `
    : `
      @page {
        @bottom-left { content: none; }
        @bottom-center { content: none; }
        @bottom-right { content: none; }
      }
    `

  const dynamicCss = `
    :root {
      --tm-body-size: ${fonts.body};
      --tm-code-size: ${fonts.code};
      --tm-margin-y: ${margins.y};
      --tm-margin-x: ${margins.x};
      --tm-columns: ${settings.columns};
    }

    @page {
      size: ${pageRuleSize};
      margin: ${margins.y} ${margins.x};
    }

    .tm-main-content {
      column-count: ${settings.columns};
    }

    .tm-toc-groups {
      column-count: ${settings.columns};
    }

    .tm-cover {
      min-height: ${settings.orientation === 'landscape' ? '155mm' : '235mm'};
    }

    ${pageNumberRules}
  `

  return `${baseDocumentCss}\n${dynamicCss}`
}
