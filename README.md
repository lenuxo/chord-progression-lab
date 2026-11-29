# Progression Lab

**English** · [简体中文](README.zh-CN.md)

A reworked fork of Progression Lab, rebuilt with React and TypeScript. Originally developed in [analyticalchem/chord-progression-lab](https://github.com/analyticalchem/chord-progression-lab). Build progressions in any key and meter, hear them on a synth piano, and see how they work.

[Try the fork](https://lenuxo.github.io/chord-progression-lab/) · [Open the guided course](https://lenuxo.github.io/chord-progression-lab/#/learn) · [Try the original demo](https://analyticalchem.github.io/chord-progression-lab/)

## What changed in this fork

- Rebuilt the application with React, TypeScript, and Vite. The Chord Lab and Learn views use client-side hash routing.
- Added five beginner lessons and three advanced lessons, with A/B listening, guided editing, feedback, and locally saved progress for each unit. The [course PRD](docs/interactive-harmony-course-prd.md) describes the lessons and their goals.
- Added a Simplified Chinese interface and a language switch that keeps the current progression or lesson open.
- Adapted the Chord Lab and lessons for phones and tablets, with touch-friendly controls and diagrams that can be swiped when wider than the screen.

## Features

- **Guided course:** use **Learn** in the site navigation. Beginner lessons progress from identifying chord tones to creating two endings of your own. Advanced lessons cover predominants, dominant sevenths, and changing meter and rhythm. Course drafts and progress are saved separately from the Chord Lab. `#/learn` opens the directory and `#/learn/endings` opens the lesson on endings directly.
- **Progression builder:** add chords from the key or borrowed/chromatic chords (♭VII, minor iv, secondary dominants, Neapolitan, Picardy third), then reorder, replace, and edit each one.
- **Chord lengths and rests:** the time lane wraps onto rows of whole bars, like lines of music. Drag a chord's right edge to change how long it plays (the chords after it move), or its left edge to move only its start, which leaves a rest of silence before it. Drop a chord onto a rest, or select the rest and pick a chord, to fill it. Everything snaps to beats (1 beat to 4 bars); the Length and Starts sliders in the Chord panel do the same from the keyboard. Lengths are kept as a share of a bar, so changing the meter keeps one-bar chords one bar long.
- **Meters and patterns:** 2/4, 3/4, 4/4, 5/4 (3 + 2), 6/8, 7/8 (2 + 2 + 3), 9/8 and 12/8, each with sustained, pulse, arpeggio or bass + chords accompaniment. A beat strip shows the count ("1 la li 2 la li…") and lights each pulse as it plays. Compound meters count their tempo in dotted quarter notes.
- **Function and tension:** chords are marked as tonic, predominant, dominant, or chromatic, with a tension curve across the progression. Click a point on the curve to select its chord and hear it.
- **Chord color:** triads, 7ths, 6ths, add9, 9ths, sus2, sus4, and inversions, labeled with Roman numerals and figured bass.
- **Voice leading:** a graph of how every voice moves between chords, with smooth and block voicings to compare, and the same notes in a table. Click a note or a whole column to hear it.
- **Circle of fifths:** shows the current key's chords and, with Show your progression on, marks your chords' roots on their wedges with arrows between them. Click a wedge to hear its chord or move the key there.
- **Library and cadences:** 14 well-known progressions and 5 cadence types to hear or load.
- **Ear training:** quizzes on progressions, cadences, and chords within a key.

## Accessibility and presentation mode

The page follows the analyticalchem web style and targets WCAG 2.1 AA: keyboard operation throughout (no single-key shortcuts), visible focus, text alternatives for every visual, light and dark themes, and a presentation mode for lecture halls (Present button, Alt + Shift + P, or `#/?present=1`; Escape exits). The typefaces (Bodoni Moda, Figtree, JetBrains Mono) are a deliberate exception to the house system-font rule and fall back to system fonts.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

The app opens in English by default. For Simplified Chinese, use `#/?lang=zh` on the Chord Lab or add `?lang=zh` after the lesson's hash path, as in `#/learn/endings?lang=zh`. The language switch keeps the current page, progression and lesson step open. Sound is generated with the Web Audio API, and progressions and settings are saved in the browser.

```sh
npm run typecheck
npm run build
npm run preview
```

The GitHub Pages workflow builds and publishes `dist/` on pushes to `main`. For other static hosts, deploy the contents of `dist/`. Hash routes use the same `index.html`, so lesson links work on refresh and under a subdirectory such as a GitHub Pages project.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Shared HTML entry point |
| `src/routes.ts` | Client-side hash routing and language selection |
| `src/Page.tsx`, `src/SiteHeader.tsx` | Chord Lab layout and shared navigation |
| `src/course/` | Guided lessons, feedback and locally saved course progress |
| `src/lab.ts` | Progression state, timing, persistence and playback coordination |
| `src/theory.ts`, `src/data.ts` | Harmony, chord voicings, presets, cadences and meters |
| `src/audio.ts` | Web Audio synth, accompaniment and transport |
| `src/Transport.tsx`, `src/Timeline.tsx`, `src/Inspector.tsx` | Playback settings and progression editing |
| `src/Charts.tsx`, `src/Analysis.tsx` | Keyboard, charts and analysis table |
| `src/Practice.tsx` | Preset previews and ear training |
| `src/i18n.tsx`, `src/ModelNotes.tsx` | Runtime messages and bilingual model notes |
| `src/styles.css`, `src/views.css` | Layout, themes and presentation styles |
