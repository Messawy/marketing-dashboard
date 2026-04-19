# Content Creator Platform — Product & System Design

An AI-powered web platform that lets marketing teams generate, manage, and
export all content tasks (scripts, posts, design briefs) from a single place,
adapted to each company's brand voice.

Initial tenants: **hulul.ai** and **widebot.ai**. Architecture is multi-tenant
from day one so additional brands can be onboarded without code changes.

---

## 1. Full Product Structure

### 1.1 Top-level pages

| # | Route | Page | Purpose |
|---|-------|------|---------|
| 1 | `/login` | Sign in | Email + Google/Microsoft SSO |
| 2 | `/select-company` | Company Selector | Choose `hulul.ai` or `widebot.ai` (or any future brand) |
| 3 | `/dashboard` | Workspace Home | Recent tasks, drafts, team activity, quick-start |
| 4 | `/new` | New Content Task (wizard) | 4-step guided flow (see §1.2) |
| 5 | `/tasks` | Tasks Library | All saved tasks; filter by status/type/owner |
| 6 | `/tasks/:id` | Task Detail | View generated output, edit, version history, export |
| 7 | `/templates` | Templates | Reusable prompt + structure templates per content type |
| 8 | `/brand` | Brand Hub (per company) | Tone of voice, guidelines, audience, references, asset library |
| 9 | `/team` | Team & Collaboration | Members, roles, comments inbox |
| 10 | `/settings` | Settings | API keys, billing, integrations (Slack, Drive, Notion) |
| 11 | `/admin` | Admin (internal) | Brand onboarding, model tuning, analytics |

### 1.2 The core wizard flow (`/new`)

```
Step 1: Company     →  Step 2: Brief       →  Step 3: Generate     →  Step 4: Review & Export
hulul.ai               Title                   Streaming output         Inline editor
widebot.ai             Content Type            Regenerate sections      PDF / DOCX / Notion
                       Language (AR/EN/Both)   Apply template           Save / Assign / Share
                       Objective, audience,
                       references (optional)
```

Content types in Step 2:

- **Motion Video Script** (animated reels, motion graphics)
- **Real-life Video Script** (human talent, locations)
- **Static Post** (single image)
- **Carousel Post** (multi-slide)

Language selector: Arabic / English / **Both** (the system produces a parallel
bilingual output when "Both" is chosen; RTL/LTR rendering is handled per block).

### 1.3 Feature matrix

| Feature | Description |
|---|---|
| Guided wizard | 4-step flow, auto-saves every step |
| Brand-aware generation | Each company has its own tone, glossary, do/don't lists |
| Dual output | Content Creation Output **and** Design Brief in one doc |
| Inline editing | Click any block to edit; regenerate per block |
| Versioning | Every save is a version; diff view between versions |
| Export | PDF, DOCX, Markdown, Notion, Google Docs, Figma-ready design brief |
| Save & reuse | Save tasks, duplicate, fork into new language |
| Templates | System + custom templates keyed to content type |
| Collaboration | Comments, mentions, assignees, review/approve workflow |
| Smart suggestions | Hooks, CTAs, hashtags generated on demand |
| Analytics (phase 2) | Track which generated content shipped and performed |

---

## 2. UI / UX Wireframe Description

Design language: clean, editorial, generous whitespace, large typography,
bilingual-first (RTL/LTR aware). Primary accent varies by selected company
(Hulul uses its palette, WideBot uses its own — the shell re-themes on
company switch).

### 2.1 Company Selector (`/select-company`)

```
┌──────────────────────────────────────────────────────────────┐
│  Who are we creating for today?                              │
│                                                              │
│   ┌────────────────────┐     ┌────────────────────┐          │
│   │   [ hulul.ai ]     │     │   [ widebot.ai ]   │          │
│   │   Logo             │     │   Logo             │          │
│   │   Tone: …          │     │   Tone: …          │          │
│   │   Audience: …      │     │   Audience: …      │          │
│   │   [ Select ]       │     │   [ Select ]       │          │
│   └────────────────────┘     └────────────────────┘          │
│                                                              │
│                  + Add another brand (admin)                 │
└──────────────────────────────────────────────────────────────┘
```

### 2.2 Wizard — Step 2 (Brief)

```
┌──────────────── hulul.ai  ───────────────────────────────────┐
│ Step 2 of 4 — Tell us about your content                     │
│                                                              │
│ Title       [ ____________________________________________ ] │
│ Type        ( ) Motion Video   ( ) Real-life Video           │
│             ( ) Static Post    (•) Carousel                  │
│ Language    [x] Arabic  [x] English  ( Both produces parallel)│
│ Objective   [ awareness / lead-gen / launch / … ]            │
│ Audience    [ decision-makers in SMB  … ]                    │
│ References  [ drop links / files ]                           │
│                                                              │
│                                   [ Back ] [ Generate → ]    │
└──────────────────────────────────────────────────────────────┘
```

### 2.3 Wizard — Step 3 (Generate, streaming)

Two-column layout. Left: the brief (locked, collapsible). Right: the output
streams in as typed blocks, grouped into two tabs — **Content** and
**Design Brief** — each block has `Regenerate`, `Copy`, `Edit`, `Lock` icons.

### 2.4 Wizard — Step 4 (Review & Export)

Full-width document view that mirrors the final exported PDF. A sticky right
rail shows:

- Export (PDF / DOCX / Markdown / Notion / Google Docs)
- Assign to teammate
- Add to campaign
- Save as template
- Share link (view / comment / edit)

### 2.5 Output document structure (applies to both preview and export)

For video content types (Motion / Real-life):

```
▸ Hook                         (1–2 lines, the scroll-stopper)
▸ Full Script                  (complete narrative)
▸ Scene Breakdown              (table: #, timestamp, visual, on-screen text, VO, SFX)
▸ Voiceover Script             (read-ready, with pacing cues)
▸ Suggested Captions           (3 variations, per selected language)
▸ CTA                          (3 options, ranked)
────────────────────────────────────
▸ Design Brief
    • Project Title
    • Objective / Purpose
    • Platform & Format        (Reel / TikTok / YouTube Short …)
    • Dimensions               (9:16 1080×1920, 1:1, 4:5 …)
    • Final Copy / Text        (tone-aligned, per language)
    • Visual Direction         (mood, style, palette, type, refs)
```

For static / carousel:

```
▸ Caption                      (long + short variations)
▸ Slides                       (Slide 1 … Slide N — headline, body, visual cue)
▸ Headlines                    (5 options, ranked)
▸ CTA options                  (3 options)
────────────────────────────────────
▸ Design Brief                 (same structure as above)
```

### 2.6 Interaction details

- **Block-level regeneration** — every block is independently regenerable with
  an optional nudge ("shorter", "more playful", "add a stat").
- **Bilingual view** — when language is "Both", each block shows two
  side-by-side sub-blocks (Arabic RTL on the right, English LTR on the left);
  exports render them as parallel columns.
- **Tone-of-voice chip** — always visible in the header; clicking it opens the
  brand's guideline drawer so writers can see what the model is following.
- **Autosave + draft indicator** — every 5 s; offline-safe via local queue.
- **Keyboard-first** — ⌘K opens a command palette (new task, search tasks,
  switch company, invite teammate, export).

---

## 3. Database Structure (basic)

Postgres-style relational schema. JSONB used where the shape is fluid (e.g. AI
output blocks). IDs are ULIDs.

```
organizations
  id, name, plan, created_at

users
  id, org_id (fk), email, name, avatar_url, role, locale, created_at

brands                       -- e.g. hulul.ai, widebot.ai
  id, org_id (fk), slug, name, logo_url,
  primary_color, secondary_color,
  tone_of_voice (jsonb),     -- attributes, do/don't, examples
  audience (jsonb),          -- personas, segments
  style_guide (jsonb),       -- typography, imagery rules
  glossary (jsonb),          -- approved terms, forbidden terms
  created_at, updated_at

brand_references             -- uploaded PDFs, URLs, past posts
  id, brand_id (fk), type, url, embedding (vector), meta (jsonb)

tasks                        -- a content job
  id, org_id, brand_id, created_by (fk user),
  title, content_type,       -- motion | reallife | static | carousel
  languages (text[]),        -- {ar}, {en}, or {ar,en}
  objective, audience_override,
  status,                    -- draft | generating | review | approved | archived
  assignee_id (fk user),
  current_version_id (fk),
  created_at, updated_at

task_versions                -- every save is a snapshot
  id, task_id (fk), version_number,
  output (jsonb),            -- structured content + design brief
  model_meta (jsonb),        -- model, prompt_hash, tokens, cost
  created_by (fk user), created_at

task_blocks                  -- optional fine-grained table for per-block edits
  id, task_version_id (fk), kind,       -- hook|script|scene|caption|cta|brief.visual ...
  language, locked (bool), content (jsonb), order_index

comments
  id, task_id (fk), author_id (fk user), block_id (nullable),
  body, resolved (bool), created_at

templates
  id, org_id, brand_id (nullable), content_type, name,
  structure (jsonb), prompt_overrides (jsonb), created_by, created_at

exports
  id, task_version_id (fk), format,     -- pdf|docx|md|notion|gdocs
  url, size_bytes, created_at

audit_log
  id, org_id, actor_id, action, target_type, target_id, meta (jsonb), created_at
```

Indexes: `tasks (org_id, brand_id, status, updated_at desc)`,
`task_versions (task_id, version_number desc)`, vector index on
`brand_references.embedding` for retrieval.

---

## 4. AI Workflow

### 4.1 High-level pipeline

```
┌──────────┐   ┌──────────────┐   ┌────────────────┐   ┌──────────────┐
│  Input   │ → │  Brand RAG   │ → │  Planner LLM   │ → │ Writer LLM   │
│ (wizard) │   │ (retrieval)  │   │ (structure)    │   │ (blocks)     │
└──────────┘   └──────────────┘   └────────────────┘   └──────┬───────┘
                                                              │
                      ┌──────────────┐   ┌───────────────┐    │
                      │ Design-brief │ ← │  Critic LLM   │ ← ─┘
                      │   builder    │   │ (tone check)  │
                      └──────┬───────┘   └───────────────┘
                             │
                             ▼
                 ┌──────────────────────────┐
                 │ Structured JSON output   │
                 │ (streamed to UI, stored) │
                 └──────────────────────────┘
```

### 4.2 Stage detail

1. **Input normalization.** Wizard payload is validated and transformed into a
   canonical `ContentBrief` object (title, type, languages, objective,
   audience, references).

2. **Brand retrieval (RAG).** The brand's `style_guide`, `tone_of_voice`,
   `glossary`, and top-k vector hits from `brand_references` are fetched and
   packed into a reusable "brand card" that prefixes every model call. This
   brand card is cached per brand and prompt-cached on the Claude API to keep
   latency and cost down on repeat generations.

3. **Planner pass.** A small, fast model (e.g. Claude Haiku) produces the
   outline that matches the content type's schema — scene list for video,
   slide list for carousel, single layout for static. Output is strict JSON.

4. **Writer pass.** A stronger model (Claude Sonnet/Opus) fills in each block.
   Generation is **streamed per block** so the UI can render as tokens arrive
   and the user can stop / redirect mid-stream.

5. **Critic pass.** A lightweight critic verifies tone-of-voice adherence,
   glossary compliance (forbidden terms), length constraints, and bilingual
   parity. Failures trigger a targeted rewrite of only the offending block.

6. **Design-brief synthesis.** A dedicated prompt transforms the final content
   into the design-brief schema (Project Title, Objective, Platform & Format,
   Dimensions, Final Copy, Visual Direction). Dimensions are inferred from
   content type (Reel → 9:16, Carousel → 4:5, etc.) and can be overridden.

7. **Persistence.** The whole result is stored as a `task_version` with the
   block-level table populated so edits and regenerations can target single
   blocks without rewriting the whole document.

### 4.3 Bilingual handling

When language is "Both", the writer runs in **parallel-mode**: it produces each
block twice, conditioned on the same plan but with language-specific
style_guide overrides, then a parity critic ensures meaning alignment (not
literal translation). Arabic is always rendered RTL; English LTR. Export
preserves the parallel layout.

### 4.4 Smart suggestions

Hooks and CTAs are served by a dedicated lightweight endpoint that returns N
ranked options with short rationales, cached per (brand, content_type,
objective) tuple. The suggest endpoint is called on demand from the editor,
not only at generation time.

### 4.5 Guardrails

- JSON-schema-validated model output; invalid responses are retried once with
  the validation error fed back in.
- PII / profanity filter on inputs and outputs.
- Hard caps on token usage per task; soft caps per org with alerts.
- Every generation stores `model_meta` (model id, prompt hash, tokens, cost)
  for audit and cost analytics.

---

## 5. Scalability & Uniqueness

### 5.1 Scalability

- **Multi-tenant from day one.** `org_id` + `brand_id` on every row; row-level
  security in the database. Adding a new brand is a configuration task, not a
  code change.
- **Async generation.** Generation runs in a queue (e.g. BullMQ / SQS) so the
  HTTP layer is never blocked; UI receives results over SSE/WebSocket.
- **Model router.** A thin abstraction in front of model providers lets us
  swap models per stage without touching product code, and route by latency,
  cost, or quality tier.
- **Prompt caching.** Brand cards and style guides are sent as a cached prefix
  so repeat generations for the same brand are cheap and fast.
- **Embeddings + vector store** for brand references scales to thousands of
  past assets without polluting the prompt.
- **Versioned templates** so model and prompt changes can be rolled out to a
  subset of brands before going global.
- **Export pipeline is stateless.** PDF/DOCX rendering happens in workers that
  can scale horizontally; results are stored in object storage with signed
  URLs.

### 5.2 Things that would make this product stand out

1. **Brand-card marketplace (internal).** Every new brand becomes a reusable
   "brand card" — tone, glossary, references, examples. Agencies can clone a
   card to bootstrap a new client in minutes.
2. **Design-brief → Figma handoff.** One click sends the Design Brief to Figma
   as a prefilled frame (dimensions, copy, palette, references). Closes the
   loop with designers instead of asking them to re-read a PDF.
3. **Performance feedback loop.** When a piece of content ships, pull its
   performance from the existing marketing dashboard and feed winners back
   into the brand's "best-of" reference pool. The model literally learns what
   works for each brand over time.
4. **Bilingual parity, not translation.** Most tools translate. This one
   writes in both languages natively from the same plan, which matters in
   MENA markets where straight translation reads as foreign.
5. **Block-level regeneration with nudges.** "Shorter", "add a stat", "less
   corporate" on any block — makes the editor feel alive vs. batch-generate
   tools.
6. **Storyboard preview for video scripts.** Auto-generate a rough
   shot-by-shot storyboard (AI-image thumbnails per scene) so real-life
   shoots and motion designers start from a visual, not a wall of text.
7. **Campaign mode.** Group tasks into a campaign so a launch produces a
   consistent set of assets (reel + carousel + static + stories) generated
   from one master brief with shared hook/CTA DNA.
8. **Approval workflow with legal/brand guardrails.** Policies like "all
   claims about security must cite the compliance page" are enforced by the
   critic pass before a task can be marked approved.
9. **Voice-of-founder mode.** Upload transcripts of the founder / exec; the
   model can write in their first-person voice for thought-leadership posts.
10. **Offline-first editor.** Drafts survive flaky connections — important for
    on-location shoots where scripts are being tweaked on a phone.

---

## 6. Suggested rollout

| Phase | Scope |
|---|---|
| **MVP (6–8 wks)** | Company selector, wizard, generation, inline edit, PDF/DOCX export, two brands loaded, basic auth |
| **v1.1** | Templates, save/reuse, team comments & assignees, Notion/Google Docs export |
| **v1.2** | Campaign mode, Figma handoff, storyboard previews |
| **v2** | Performance feedback loop wired to the existing marketing dashboard, brand-card marketplace, fine-tuned per-brand adapter models |
