# Homework + AI Exercises — functional prototype

Prototype of the new teacher journey for Flexge Partner, centred on **Homework**, with AI Exercises as a way to create homework (not a hidden tab inside Student App).

Built from the heuristic analysis of the current flow (12 screens) and the discovery with private teachers (9 interviews, opportunities doc).

**Live:** https://homeworkai-gamma.vercel.app/

## Design System

The UI uses the Flexge Design System from [rmdesignoid/flexgepartnerdashboard](https://github.com/rmdesignoid/flexgepartnerdashboard), copied into `src/design-system/` (tokens, palette, components, motion) with its assets in `public/design-system/` and the local Inter font. Screens compose DS components (`Sidebar`, `Button`, `Badge`, `Avatar`, `Input`, `Select`, `MultiSelect`, `Tabs`, `SegmentedControl`, `Toggle`, `Switch`, `Checkbox`, `Radio`, `Table`, `DropdownMenu`, `Popover`, `Dialog`, `Sonner`, `Progress`, `Spinner`) and use `--ds-*` tokens; `src/styles.css` only holds layout.

Proposed additions to the DS core, marked as proposals in `src/design-system/`:
- `Badge` tone `accent` for AI identity (uses the existing `--ds-status-violet` tokens)
- `Sheet`, a side panel built on the DS Dialog for longer forms (Publish & send, homework details) Provides the dialog layer context so popovers inside it (e.g. MultiSelect) open above the sheet.
- `description` on `DropdownMenu` items, for a supporting line under the label

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in dist/
```

Stack: React 18 + Vite + TypeScript, no UI library. Data is fake and saved in `localStorage`. The "AI" is simulated with a hand-written sentence bank per topic (`src/generator.ts`).

## What's in it

| Route | Screen | Why (finding / opportunity) |
| --- | --- | --- |
| `#/start` | Prototype guide (PT-BR) with test scenarios and controls | For the team and usability tests |
| `#/homework` | Homework hub: status cards as filters, late alerts, edit title/due date, remind, delete | Homework was only reachable through Students → student → tab; no overview |
| `#/library` | Assign from library, "Didn't find it? Create with AI", empty search → generate about the term | Entry point priority 1 |
| `#/students`, `#/students/:id` | Homework column, "New homework" (library or AI), difficulties with "Create practice", trail-completed banner | Entry points priority 1–2, H12 personalisation |
| `#/ai` | AI Exercises list: status, who it was made for, sent or not, duplicate free | Studio hidden, dead end after publishing |
| `#/ai/new` | Wizard: For whom → What → Formats, with motion previews per practice type, mixed formats, question count, live cost | Naming, required/optional confusion, cost inconsistency, no type preview |
| `#/ai/:id/generating` | Progress, can leave the page, toast when ready, failure with credit refund | Blocking loading, no refund rule |
| `#/ai/:id` | Review: inline edit, regenerate one question, add question/format, interactive student preview, Publish & send drawer | No preview before publish, can't add or mix, assignment was a checkbox |

Added after reviewing the discovery opportunities:
- Review: Duplicate (free) × Generate a new version (replaces, uses credits) × new exercise; instructions for the student; report a problem per question
- Homework: "By student" view, mistakes in one place with "Practise these mistakes", homework that counts towards the weekly goal
- `#/lessons/:id` Class summary → homework from the class, post-class suggestion in Homework (phase 2, P4)
- `#/planner` Planner with homework per upcoming class, due on the class day (phase 2, P4)
- `#/start` Get Started with real use cases; `#/guide` prototype guide with a funnel per entry point (started → generated → sent)
- Buy credits and low-balance warnings

Costs marked **to confirm** still depend on product decisions (P8).
