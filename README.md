# ScapWeb - Code Formatter & Data Extractor

A professional, fast web-based **code formatter** with syntax highlighting, a powerful **web data extractor**, **media transcript extractor**, **translation**, and **text-to-speech** — built with Next.js 15, React 18, TypeScript, Monaco Editor, and Tailwind CSS.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Pages & Routes](#pages--routes)
- [Sidebar Navigation](#sidebar-navigation)
- [Code Formatter](#code-formatter)
- [SQL Formatter Settings](#sql-formatter-settings)
- [Data Extractor](#data-extractor)
- [File Upload](#file-upload)
- [Translation](#translation)
- [Text-to-Speech](#text-to-speech)
- [API Reference](#api-reference)
- [Supported Languages](#supported-languages)
- [Themes](#themes)
- [State Management](#state-management)
- [Configuration](#configuration)
- [Scripts](#scripts)

---

## Overview

**ScapWeb** is a multi-tool developer platform with sidebar navigation:

1. **Code Formatter** — A full-featured online code editor powered by Monaco Editor (the same editor behind VS Code). Supports 30+ programming languages, T-SQL stored procedure formatting via PoorSQL engine, code beautification via Prettier, minification, diff comparison, code sharing, and PNG export.

2. **Data Extractor** — Split into two sections:
   - **Media Extractor** — Extract transcripts, metadata, and content from YouTube videos and uploaded audio/video files. Includes lyrics lookup, translation (25+ languages), and text-to-speech.
   - **Web Extractor** — Scrape and extract structured data (emails, phone numbers, links, images, social media profiles, meta tags) from any website. Smart scraping with Puppeteer XHR interception for JS-rendered sites. Supports file upload for text-based documents.

---

## Features

### Sidebar Navigation

| Feature | Description |
|---------|-------------|
| **Left Sidebar (180px)** | Persistent navigation with Code Formatter and Data Extractor views |
| **Single-Page App** | Switch between views without page reload |
| **Theme Toggle** | Dark/Light mode toggle at the bottom of sidebar |
| **Active Indicator** | Colored background + left indicator bar for active view |

### Code Formatter

| Feature | Description |
|---------|-------------|
| **Syntax Highlighting** | 30+ languages with Monaco Editor |
| **Code Beautification** | Prettier-based formatting for JS, TS, JSON, HTML, CSS, XML |
| **T-SQL Formatting** | PoorSQL engine for stored procedures, BEGIN/END blocks, DECLARE @ variables |
| **SQL Dialect Support** | T-SQL (SQL Server), MySQL, PL/SQL (Oracle), PostgreSQL |
| **T-SQL Auto-Detection** | Auto-detects stored procedures from CREATE PROCEDURE, DECLARE @, SET NOCOUNT |
| **SQL Formatter Settings** | Right-side panel with live before/after preview and all PoorSQL options |
| **Code Minification** | Minify JS, JSON, HTML, CSS |
| **Auto-Detect Language** | Heuristic-based language detection from code content |
| **Diff / Compare Mode** | Side-by-side code comparison with Monaco DiffEditor |
| **4 Editor Themes** | VS Code Dark, VS Code Light, Dracula, Monokai |
| **Font Customization** | Fira Code, JetBrains Mono, Consolas, Courier New (10–24px) |
| **Editor Options** | Line numbers, word wrap, minimap, tab size (2/4/6/8) |
| **Export as PNG** | Carbon-style code screenshots |
| **Copy to Clipboard** | One-click copy |
| **Download** | Download as .txt, .json, .sql, or language-specific extension |
| **Share via URL** | Base64-encoded shareable links |
| **History Panel** | Last 30 code snippets saved and browsable |
| **JSON Validation** | Real-time JSON error detection with inline messages |
| **Status Bar** | Lines, characters, words, file size, encoding |
| **Keyboard Shortcuts** | Ctrl+S to format |
| **Dark / Light Mode** | Full theme toggle across the app |

### SQL Formatter Settings Panel

| Option | Description |
|--------|-------------|
| **Indent String** | Tab or 2/4/6/8 spaces |
| **Spaces per Tab** | 1–8 |
| **Max Line Width** | 40–999 |
| **Statement Breaks** | Lines between statements (0–5) |
| **Clause Breaks** | Lines between clauses (0–5) |
| **Expand Comma Lists** | Break comma-delimited lists onto new lines |
| **Trailing Commas** | Comma at end of line vs start of next |
| **Space After Comma** | Add space after expanded comma |
| **Expand Boolean Expressions** | AND/OR cause linebreak |
| **Expand CASE Expressions** | WHEN/THEN on new lines |
| **Expand BETWEEN Conditions** | BETWEEN max on new line |
| **Expand IN Lists** | IN() arguments on new lines |
| **Break Join ON Sections** | ON clause on its own line |
| **Uppercase Keywords** | Auto-uppercase SELECT, FROM, WHERE etc. |
| **Keyword Standardization** | Replace less-common T-SQL keywords with standard forms |
| **Live Preview** | Side-by-side before/after preview that updates in real-time |
| **Apply & Format** | One-click apply settings and format editor code |

### Data Extractor — Media Section

| Feature | Description |
|---------|-------------|
| **YouTube Transcripts** | Full video transcript with timestamps, language fallbacks (en → hi → auto) |
| **Video Description** | Extracted from YouTube page HTML |
| **Channel Name** | Extracted from video metadata |
| **Document View** | Full readable transcript formatted as paragraphs |
| **Content Summary** | Auto-generated from opening/middle/closing excerpts |
| **Key Topics** | Frequency analysis of meaningful words (top 20) |
| **Audio/Video Upload** | Upload .mp3, .wav, .mp4, .mkv, .avi, .webm, .ogg, .flac, .aac, .m4a |
| **ID3 Metadata** | Extract title, artist, album, year from audio files |
| **Lyrics Lookup** | Auto-fetch song lyrics from lyrics.ovh API using ID3 tags |
| **Subtitle Upload** | Upload .srt, .vtt files for transcript extraction |
| **Translation** | Translate transcript to 25+ languages with side-by-side view |
| **Text-to-Speech** | Read transcript aloud with auto language detection |
| **Transcript Scanning** | Emails, phones, and URLs mentioned in video are also extracted |

### Data Extractor — Web Section

| Feature | Description |
|---------|-------------|
| **Website Scraping** | Extract data from any webpage URL |
| **Smart Fetching** | Simple HTTP first, headless Chrome fallback for bot-protected sites |
| **XHR Interception** | Puppeteer intercepts API responses to capture article content from JS-rendered sites |
| **Auto-Click** | Clicks "Continue reading", "Read more" buttons automatically |
| **Document View** | Full page content as readable document with headings |
| **Content Summary** | Auto-generated summary from page paragraphs + key topics |
| **Email Extraction** | Regex + mailto: link parsing |
| **Phone Extraction** | Regex + tel: link parsing with digit validation |
| **Link Extraction** | All hyperlinks with text and resolved URLs |
| **Image Extraction** | All images with alt text |
| **Social Media Links** | Twitter, Facebook, Instagram, LinkedIn, GitHub, TikTok, YouTube |
| **Meta Tags** | Title, description, OG tags, all meta properties |
| **Headings** | H1, H2, H3 content extraction |
| **File Upload** | Upload .txt, .csv, .json, .html, .xml, .md, .sql, .log files |
| **JSON-LD Parsing** | Structured data from schema.org markup |
| **Filtered Extraction** | Choose specific data types to extract |
| **Copy / Download JSON** | Export results as formatted JSON |

### Translation (25+ Languages)

| Feature | Description |
|---------|-------------|
| **Server-side API** | Routes through `/api/translate` to avoid CORS issues |
| **Google Translate** | Free, no API key required |
| **25+ Languages** | English, Hindi, Spanish, French, German, Chinese, Japanese, Korean, Arabic, Portuguese, Russian, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, Italian, Dutch, Turkish, Thai, Vietnamese |
| **Full Transcript** | Translates entire transcript text |
| **Segment Translation** | Each timestamped segment translated individually |
| **Side-by-Side View** | Original (left) + Translated (right) columns |
| **Dual Display** | Each segment shows original text + translation below in blue |
| **Copy Both** | Copies both original and translated text |
| **Chunk Handling** | Splits long text into 500-char chunks to avoid URL limits |

### Text-to-Speech (Read Aloud)

| Feature | Description |
|---------|-------------|
| **Browser Native** | Uses SpeechSynthesis API — no API key, works offline |
| **Auto Language Detection** | Detects script: Devanagari → Hindi, Bengali → bn, Telugu → te, Tamil → ta, etc. |
| **15+ Scripts** | Hindi, Bengali, Telugu, Tamil, Punjabi, Gujarati, Oriya, Malayalam, Kannada, Arabic, Chinese, Japanese, Korean + all Latin-script languages |
| **Read All** | Read entire transcript with one click |
| **Read Segment** | Hover any segment → click play to read just that line |
| **Highlight Active** | Currently speaking segment highlighted in blue |
| **Chunked Playback** | Splits long text into 200-char chunks for reliable synthesis |
| **Voice Matching** | Finds best available browser voice for detected language |
| **Stop Control** | Click Stop or red X to stop reading at any time |

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **Next.js 15** | React framework with App Router |
| **React 18** | UI library |
| **TypeScript 5.4** | Type safety |
| **Monaco Editor** | Code editor (via `@monaco-editor/react`) |
| **Prettier** | Code beautification |
| **sql-formatter** | SQL formatting (MySQL, PL/SQL, PostgreSQL) |
| **poor-mans-t-sql-formatter** | T-SQL / SQL Server formatting (PoorSQL engine) |
| **Tailwind CSS 3.4** | Utility-first styling |
| **Zustand** | Lightweight state management with persistence |
| **Cheerio** | Server-side HTML parsing |
| **Puppeteer Core** | Headless Chrome for JavaScript-rendered pages + XHR interception |
| **youtube-transcript** | YouTube video transcript extraction |
| **Google Translate API** | Free server-side translation (25+ languages) |
| **SpeechSynthesis API** | Browser-native text-to-speech |
| **lucide-react** | Icon library |
| **react-hot-toast** | Toast notifications |
| **html-to-image** | Code screenshot export |

---

## Project Structure

```
ScapWeb/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root HTML layout, metadata, fonts
│   │   ├── page.tsx                      # Main page — Sidebar + Formatter/Extractor views
│   │   ├── globals.css                   # Base CSS, scrollbars, animations
│   │   ├── extract/
│   │   │   └── page.tsx                  # Standalone Data Extractor page (legacy)
│   │   └── api/
│   │       ├── extract/
│   │       │   └── route.ts             # Web scraper API (enhanced with XHR interception)
│   │       ├── extract-file/
│   │       │   └── route.ts             # File upload extraction API
│   │       ├── extract-media/
│   │       │   └── route.ts             # Audio/video file + lyrics extraction API
│   │       └── translate/
│   │           └── route.ts             # Server-side translation API
│   │
│   ├── components/
│   │   ├── Sidebar.tsx                   # Left navigation sidebar (180px)
│   │   ├── Header.tsx                    # Top bar: branding, theme toggle
│   │   ├── Toolbar.tsx                   # Actions: format, minify, copy, download, diff, SQL options
│   │   ├── CodeEditor.tsx                # Monaco Editor wrapper
│   │   ├── DiffViewer.tsx                # Side-by-side diff comparison
│   │   ├── LanguageSelector.tsx          # Searchable language dropdown
│   │   ├── StatusBar.tsx                 # Bottom stats bar
│   │   ├── HistoryPanel.tsx              # Sliding snippet history sidebar (right)
│   │   ├── SqlFormatterPanel.tsx          # SQL formatter settings + live preview (right)
│   │   ├── ExtractorView.tsx             # Media + Web extractor views with translation & TTS
│   │   ├── ErrorBanner.tsx               # Error alert banner
│   │   └── WelcomeOverlay.tsx            # Empty state with sample snippets
│   │
│   ├── store/
│   │   └── editorStore.ts                # Zustand store (code, settings, SQL options, history, view)
│   │
│   ├── lib/
│   │   ├── formatters.ts                 # Beautify & minify logic (Prettier + PoorSQL)
│   │   ├── languages.ts                  # 35+ language definitions, detection & SQL dialects
│   │   ├── themes.ts                     # Theme data for Monaco
│   │   └── utils.ts                      # Helpers: clipboard, download, share, export
│   │
│   └── types/
│       ├── index.ts                      # TypeScript interfaces (incl. SqlFormatOptions)
│       └── poor-mans-t-sql-formatter.d.ts # Type declarations for PoorSQL
│
├── public/                               # Static assets
├── ReadDoc.html                          # Project documentation (HTML)
├── MydocStep.html                        # Step-by-step build guide (HTML)
├── package.json                          # Dependencies & scripts
├── next.config.js                        # Next.js configuration
├── tailwind.config.js                    # Tailwind theme & plugins
├── tsconfig.json                         # TypeScript config
└── postcss.config.js                     # PostCSS plugins
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **npm** or **yarn**
- **Google Chrome** (required for headless scraping of bot-protected sites)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd ScapWeb

# Install dependencies
npm install

# Start development server
npm run dev

# Or build and run production
npm run build
npm start
```

### Access

- **Application**: http://localhost:4000
- Use the **sidebar** to switch between Code Formatter and Data Extractor

---

## Pages & Routes

| Route | Type | Description |
|-------|------|-------------|
| `/` | Static | Main page — Sidebar + Code Formatter / Data Extractor views |
| `/extract` | Static | Standalone Data Extractor page (legacy) |
| `/api/extract` | Dynamic (POST) | Web scraping API with XHR interception |
| `/api/extract-file` | Dynamic (POST) | File upload extraction API |
| `/api/extract-media` | Dynamic (POST) | Audio/video file + lyrics extraction API |
| `/api/translate` | Dynamic (POST) | Server-side translation API |

---

## Sidebar Navigation

The app uses a 180px left sidebar for navigation:

- **Code Formatter** (blue icon) — Full code editor with formatting tools
- **Data Extractor** (red icon) — Media + Web extraction tools
- **Theme Toggle** — Dark/Light mode at sidebar bottom
- Active view has colored background + left indicator bar
- Both views are embedded in the same page (no page reload)

---

## Code Formatter

The formatter view provides a full code editing experience:

1. **Write or paste code** into the Monaco Editor
2. **Select a language** from 35+ options (or auto-detect)
3. **Format** using Prettier or PoorSQL (Ctrl+S)
4. **Configure SQL options** via the settings panel (for T-SQL)
5. **Compare** code versions using Diff mode
6. **Export** as PNG, download as file, copy to clipboard, or share via URL
7. **Browse history** of your last 30 formatted snippets

### Supported Formatting

| Language | Beautify | Minify | Engine |
|----------|----------|--------|--------|
| JavaScript / JSX | Yes | Yes | Prettier |
| TypeScript / TSX | Yes | Yes | Prettier |
| JSON | Yes | Yes | Native |
| HTML | Yes | Yes | Prettier |
| CSS | Yes | Yes | Prettier |
| SCSS / Less | Yes | Yes | Prettier |
| T-SQL (SQL Server) | Yes | No | PoorSQL |
| MySQL | Yes | No | sql-formatter |
| PL/SQL (Oracle) | Yes | No | sql-formatter |
| PostgreSQL | Yes | No | sql-formatter |
| SQL (generic) | Yes | No | sql-formatter |
| XML | Yes | No | Custom |

---

## SQL Formatter Settings

Click **SQL Options** in the toolbar to open the right-side settings panel:

- **Left panel**: All formatting options (Indentation, Line Breaks, Expansion, Keywords)
- **Right panel**: Live before/after code preview that updates when you change any option
- **Apply & Format Code**: Applies settings to the editor code and closes the panel
- **Reset**: Restores all options to defaults
- All settings are **persisted** to localStorage

---

## Data Extractor

The extractor has two sections accessible via toggle cards:

### Media Extractor (Red Theme)
- Paste a **YouTube URL** to extract transcript, description, metadata
- **Upload audio/video files** (.mp3, .wav, .mp4, etc.) — extracts ID3 tags + fetches lyrics
- **Upload subtitle files** (.srt, .vtt) — parses timestamped transcript
- **Translate** transcript to 25+ languages (side-by-side view)
- **Read Aloud** — text-to-speech with auto language detection

### Web Extractor (Blue Theme)
- Enter any **website URL** to extract emails, phones, links, images, meta, headings
- **Upload documents** (.txt, .csv, .json, .html, .md, .sql, .log)
- **Document tab** — Full page content as readable document
- **Summary tab** — Auto-generated content summary + key topics
- Smart scraping with **Puppeteer XHR interception** for JS-rendered sites

---

## API Reference

### `POST /api/extract`

Web scraping with smart fetching and XHR interception.

**Request Body:**
```json
{
  "url": "https://example.com",
  "extract": ["emails", "phone_numbers", "links"]
}
```

**Response includes:** `emails`, `phone_numbers`, `social_links`, `links`, `images`, `meta`, `headings`, `summary`, `content_summary`, `key_topics`, `document_text`, `transcript` (YouTube), `video_description`

### `POST /api/extract-file`

Upload and extract data from text-based files.

**Request:** `multipart/form-data` with `file` field

**Supported:** .txt, .csv, .json, .html, .xml, .md, .sql, .log

### `POST /api/extract-media`

Upload and extract data from audio/video files.

**Request:** `multipart/form-data` with `file` field

**Supported:** .mp3, .wav, .mp4, .mkv, .avi, .webm, .ogg, .flac, .aac, .m4a, .srt, .vtt

**Features:** ID3 metadata extraction, online lyrics lookup, SRT/VTT parsing

### `POST /api/translate`

Server-side translation using Google Translate.

**Request Body:**
```json
{
  "text": "Full text to translate",
  "segments": ["segment 1", "segment 2"],
  "targetLang": "en"
}
```

**Response:**
```json
{
  "translatedText": "Translated full text",
  "translatedSegments": ["translated 1", "translated 2"]
}
```

---

## Supported Languages

| Group | Languages |
|-------|-----------|
| **Popular** | JavaScript, JSON, SQL, T-SQL, MySQL, HTML, CSS, Python, C#, TypeScript |
| **Web** | JSX, TSX, SCSS, Less, XML, Markdown, YAML, GraphQL |
| **SQL Dialects** | T-SQL (SQL Server), MySQL, PL/SQL (Oracle), PostgreSQL, SQL (generic) |
| **Systems** | C, C++, Rust, Go, Java, Kotlin, Swift, Dart |
| **Scripting** | PHP, Ruby, Perl, Lua, R, Shell/Bash, PowerShell |
| **Other** | Dockerfile, INI, TOML, Objective-C, Scala, Haskell |

---

## Themes

| Theme | Type | Background |
|-------|------|------------|
| **VS Code Dark** | Dark | `#1e1e1e` |
| **VS Code Light** | Light | `#ffffff` |
| **Dracula** | Dark | `#282a36` |
| **Monokai** | Dark | `#272822` |

The app also supports a global **Dark/Light mode** toggle in the sidebar that affects the entire UI.

---

## State Management

ScapWeb uses **Zustand** for state management with `persist` middleware for localStorage persistence.

### Persisted State (survives page refresh)
- Theme, font, font size, tab size
- Line numbers, word wrap, minimap preferences
- Dark mode preference
- Selected language
- SQL formatter options (all PoorSQL settings)
- History (last 30 snippets)

### Transient State (resets on refresh)
- Current code
- Active view (formatter/extractor)
- Diff mode and diff code
- Error messages
- Formatting status
- Panel open/close states (history, SQL options)

---

## Configuration

### next.config.js
- React Strict Mode enabled
- `serverExternalPackages: ['puppeteer-core']` for server-side scraping
- Webpack: TTF font handling for Monaco, Node module fallbacks

### tailwind.config.js
- Class-based dark mode (`darkMode: 'class'`)
- Custom color palette: `brand` (blues) and `surface` (dark grays)
- Custom fonts: Fira Code, JetBrains Mono
- Custom animations: `slide-in`, `slide-in-left`, `fade-in`

### TypeScript
- Strict mode enabled
- Path alias: `@/*` maps to `./src/*`
- Target: ES5

---

## Scripts

```bash
npm run dev      # Start dev server (port 3000, hot reload)
npm run build    # Create production build
npm start        # Start production server (port 4000)
npm run lint     # Run ESLint
```

---

## License

This project is private and not licensed for redistribution.
