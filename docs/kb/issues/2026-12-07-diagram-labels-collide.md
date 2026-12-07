# Architecture diagram lines and labels ran through component names

- **Date:** 2026-12-07
- **Task / PR:** CCL-TASK-59 (follow-up to CCL-TASK-55) · PR #33
- **Tags:** `a11y`

## Problem
On the AI assistant case study (1440 px and 390 px, both themes), Nia's Monday check found:
- The flow labels "hybrid search" and "ingest" were printed over "Azure App Service" and the selected Azure OpenAI box.
- Flow lines ran through "Microsoft Entra ID" and the resource-group label.
- Markers 1 and 2 sat on top of letters in "networking" and "database".

The axe and keyboard checks were clean, so only a visual check caught it.

## Root cause
`src/scripts/ref-diagram.ts` placed each label 20 px above its marker, and each marker at the middle of its longest segment. Neither check looked at what was already there. The SVG lines sit under the HTML component text, but that text has a transparent background, so the lines showed through.

## Fix
`ref-diagram.ts` now:
- Masks a small gap in every line wherever it crosses text. It measures the text line by line with a Range, because grid-stretched label boxes are far bigger than the words.
- Slides each marker along its line until it covers no text.
- Places each label on the first of several sides that clears icons, text, markers, lines, box borders and the canvas edge. If no side is clear, it uses the side with the least overlap.

## Prevention
After any change to a diagram, or to a project's `architecture` data, take a screenshot of the diagram at 390 px and 1440 px and look at it. Watch for overlapping text: axe does not catch it. A visual regression test for the diagram in CI would catch this automatically. That is a follow-up task for Sam.
