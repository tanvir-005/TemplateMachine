# TemplateMachine

A browser-based **Competitive Programming Reference Notebook (ICPC Team Reference Document)** builder. Organize algorithms, code templates, mathematical formulas, and notes into a structured notebook, preview real A4 pagination in real time, and export a clean, print-ready PDF directly from your browser.

**Live App:** https://tanvir-005.github.io/TemplateMachine/

---

## System Overview

TemplateMachine runs **100% client-side** in the browser with no backend server or database required.

### Core Concepts

Content is organized in a three-level hierarchy:

1. **Categories** — High-level sections (for example, `Graph Theory`, `Data Structures`, `Number Theory`). A default `Basic` category is provided on startup.
2. **Topics (Blocks)** — Individual algorithms or subjects inside a category (for example, `Dijkstra`, `Segment Tree`, `Disjoint Set Union`).
3. **Snippets** — Content items inside a topic. Each topic can contain any mix of four snippet types:
   - **C++** (`.cpp`, `.cc`, `.cxx`, `.c`, `.h`, `.hpp`) — edited in CodeMirror with C++ syntax highlighting.
   - **Python** (`.py`) — edited in CodeMirror with Python syntax highlighting.
   - **LaTeX** (`.tex`) — rendered with **KaTeX** (supports inline `$...$` and display `$$...$$` / `\[...\]` math).
   - **Text** (`.txt`) — plain text notes.

### Key Capabilities

- **Cover & Metadata Setup:** Configure notebook title, team name, university/organization, contest name, date, coach, and team members.
- **Drag-and-Drop Organization:** Reorder topics within or across categories and reorder or move snippets between topics using `@dnd-kit`.
- **Single & Multi-File Upload:** Upload one or multiple supported files directly into a topic (`Upload Snippet Files`), or replace a single snippet's content (`Import File`).
- **Advanced Folder Import:** Import an entire local folder hierarchy (`Root/Category/Topic/file`) in one step with a pre-import summary and issue list for skipped/unsupported files.
- **Live Export Validation:** The **Warnings** inspector flags missing titles, empty topics, empty snippets, and LaTeX syntax errors before export.
- **Paginated A4 Print-to-PDF Engine:** Uses **Paged.js** inside an isolated preview iframe to paginate the cover page, multi-column table of contents, and code/math content with accurate page numbers, then triggers the browser's **Save as PDF** print dialog.

> **Session Storage Notice:** Notebooks exist **only in memory** for the current browser session. Refreshing or closing the tab clears unsaved work, so always export your PDF before leaving the page.

---

## How to Use

### 1. Configure Notebook Details (`Setup`)

1. Open [TemplateMachine](https://tanvir-005.github.io/TemplateMachine/).
2. Enter a **Notebook Title** (required).
3. Optionally fill in **Team Name**, **University / Organization**, **Contest Name**, **Date**, **Coach**, and add **Team Members**.
4. Click **Continue to Editor** (or use **New Blank Notebook** to reset the session).

### 2. Build & Organize Content (`Editor`)

- **Manage Categories & Topics (Left Sidebar):**
  - Add new categories, rename/delete categories, or click **Add Topic** to create a topic inside a category.
  - Use **Search tree...** to filter categories, topics, and snippets.
  - Drag and drop topics or snippets to reorganize your notebook.
- **Edit Snippets (Center Workspace):**
  - Select a topic to add **C++**, **Python**, **LaTeX**, or **Text** snippets.
  - Click **Upload Snippet Files** to select one or more `.cpp`, `.cc`, `.cxx`, `.c`, `.h`, `.hpp`, `.py`, `.txt`, or `.tex` files (up to **2 MB** each) and add them as snippets in the current topic.
  - On an individual snippet card, click **Import File** to load a single file into that snippet, or use the type dropdown to switch snippet types.
- **Check Warnings (Right Sidebar / Warnings Drawer):**
  - Review any validation errors (which block PDF export) or warnings (such as empty snippets or invalid LaTeX expressions).

### 3. Bulk Import a Folder (`Advanced Import`)

Click **Advanced Import** in the left sidebar to import a complete folder hierarchy at once:

1. Prepare a folder structured as `RootFolder / Category / Topic / files`:

   ```text
   My Template/
     Graph Theory/
       Traversal/
         bfs.cpp
         dfs.py
       Shortest Paths/
         dijkstra.cpp
     Number Theory/
       GCD LCM/
         built-in functions.cpp
       Sieve/
         sieve of eratosthenes.cpp
         modified sieve.py
   ```

   *(A ready-to-test example folder is included in the repository under `sample-import/`.)*

2. Click **Choose Folder** and select the root folder (for example, `My Template`).
3. Review the preview counts (**Categories**, **Topics**, **Snippets**) and any **Unsupported or unreadable files** listed (empty files, files over 2 MB, unsupported extensions, or files not placed inside `Category/Topic/`).
4. Click **Import Files** to merge them into your notebook. Existing matching categories and topics are reused, and duplicate snippet names automatically receive a numeric suffix.

### 4. Customize Layout & Export PDF (`Preview`)

1. Click **Preview & Export** in the top bar (or **Preview** in the navigation switcher).
2. Adjust **Document Settings** in the left panel:
   - **Page Size:** A4 (`210 × 297 mm`)
   - **Orientation:** Portrait or Landscape
   - **Content Columns:** `1 Col`, `2 Cols`, or `3 Cols` (applies to both the table of contents and content)
   - **Margins:** Standard or Compact
   - **Font Size:** Small, Medium, or Large
   - **Toggles:** Include Cover Page, Include Table of Contents, Show Page Numbers
3. Wait for pagination to finish, then click **Save as PDF**.
4. In your browser's print dialog, set the destination to **Save as PDF** (with background graphics enabled if needed) and save the file.

---

## Architecture & Tech Stack

### Technology Stack

- **UI Framework:** React 19 + Vite 8
- **State Management:** Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)
- **Styling & UI Primitives:** Tailwind CSS v4, Radix UI (`dialog`, `dropdown-menu`, `select`, `switch`, `tabs`, `tooltip`), `lucide-react`
- **Code & Math Editing/Rendering:** CodeMirror 6 (`@codemirror/view`, `@codemirror/lang-cpp`, `@codemirror/lang-python`), KaTeX
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`
- **Document Pagination:** `pagedjs`
- **Testing & Linting:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), `jsdom`, ESLint

### Project Structure

```text
├── sample-import/                  # Sample Category/Topic/file folder for testing Advanced Import
└── src/
    ├── app/                        # Redux store setup & typed hooks
    ├── features/
    │   ├── notebook/               # Notebook metadata, team members, active view state
    │   ├── categories/             # Category CRUD & selection
    │   ├── blocks/                 # Topics (blocks), snippets, drag/drop moves, search query
    │   └── document/               # PDF layout settings & sanitization
    ├── components/
    │   ├── layout/                 # App header & workspace shell
    │   ├── notebook/               # NotebookSetup view
    │   ├── blocks/                 # Category/topic tree, AdvancedImportDialog, BlockInspector
    │   ├── snippets/               # SnippetList, SnippetCard, SnippetUploader, CodeMirror/text editors
    │   ├── document/               # DocumentSettings, PDFPreview, PDFToolbar
    │   └── ui/                     # Reusable Radix/Tailwind UI primitives
    ├── compiler/                   # HTML/CSS document builder, KaTeX & code renderers, TOC, validation, Paged.js pagination & print export
    ├── lib/                        # File reading (snippetFileUpload.js), folder parsing (folderImport.js), utilities
    ├── templates/                  # Print & document stylesheet (document.css)
    └── test/                       # Unit and end-to-end workflow tests
```

---

## Local Development

### Prerequisites

- Node.js (LTS recommended) and `npm`

### Setup & Commands

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run the test suite (Vitest)
npm test

# Lint the codebase
npm run lint

# Build for production (outputs to dist/)
npm run build

# Preview the production build locally
npm run preview
```

### Deployment

The Vite config (`vite.config.js`) sets `base: "/TemplateMachine/"` for GitHub Pages hosting. To build and publish to GitHub Pages via `gh-pages`:

```bash
npm run deploy
```
