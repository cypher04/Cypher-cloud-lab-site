# Pausing a CSS rotation can freeze a blank frame, and a JS-only pause button leaves no-JS users stuck

- **Date:** 2026-12-04
- **Task / PR:** CCL-TASK-38 · https://github.com/cypher04/Cypher-cloud-lab-site/pull/15
- **Tags:** `accessibility`, `wcag-2.2.2`, `animation`, `copilot`

## Problem
Copilot flagged two gaps in the first commit of #15. (1) `animation-play-state: paused` froze all five words wherever they were; between two words (e.g. 3.4 s in) every word is at opacity 0, so the headline went blank. (2) The pause button ships `hidden` and only the script shows it, but the CSS animation ran anyway, so with JavaScript off the word rotated with no way to stop it.

## Root cause
The pause froze keyframes instead of choosing a state, and the animation lived in plain CSS while its control lived in JavaScript.

## Fix
`src/scripts/hero-motion.ts` adds `.is-live` to `.rotator`, and only `.rotator.is-live > span` animates; without it the first word stays still. Pausing works out the word on screen from the first word's `currentTime` (switching to the next word once the current one starts fading) and marks it `.is-current`; the paused CSS turns the animation off and shows only that word. Resume restarts the cycle.

## Prevention
Any auto-playing motion starts from the same script that shows its control. When pausing a cross-fade, show a chosen frame rather than freezing keyframes. Playwright check: pause at 3.4 s, 5 s, 8 s and 16.5 s must show exactly one word at opacity 1.
