# Progression Lab

**English** · [简体中文](README.zh-CN.md)

A reworked fork of Progression Lab, rebuilt with React and TypeScript. Originally developed in [analyticalchem/chord-progression-lab](https://github.com/analyticalchem/chord-progression-lab). Build progressions in any key and meter, hear them on a synth piano, and see how they work.

[Try the fork](https://lenuxo.github.io/chord-progression-lab/) · [Open the guided course](https://lenuxo.github.io/chord-progression-lab/#/learn) · [Try the original demo](https://analyticalchem.github.io/chord-progression-lab/)

## What changed in this fork

- Rebuilt the application with React, TypeScript, and Vite. Chord Lab and Learn share the site navigation, themes, presentation mode, and interactive music components.
- Added nine course units covering 36 lessons, with A/B listening, interactive exercises, feedback, and locally saved progress. The [course PRD](docs/interactive-harmony-course-v2-prd.md) describes the curriculum.
- Added a Simplified Chinese interface and a language switch that keeps the current progression or lesson open.
- Adapted the Chord Lab and lessons for phones and tablets, with touch-friendly controls and diagrams that can be swiped when wider than the screen.

## Features

- **Guided course**　Open **Learn** to browse nine units or use the starting-point check. Lessons combine A/B listening, note labels, and short interactive exercises with feedback. The final project pairs two harmonizations of the same eight-bar melody in G major and 4/4. In **My projects**, you can replay saved versions and read their descriptions.
- **Move between modules**　The course directory links to the progression builder. The keyboard, circle of fifths, and voice-leading panels in Chord Lab link to the corresponding lessons. The browser stores course progress and projects separately from the lab progression.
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

Open `#/learn` for the course directory, `#/learn/pitch` for the first lesson, or `#/learn/works` for saved course projects. The app opens in English by default. Add `?lang=zh` to a hash route for Simplified Chinese, as in `#/learn/pitch?lang=zh`. The language switch keeps your current progression or lesson step open. The browser synthesizes the sound.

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
| `src/Charts.tsx`, `src/ui.tsx` | Shared keyboard, circle of fifths, voice graph, playback controls, pulse strip, chord cards and tabs |
| `src/Analysis.tsx` | Chord Lab analysis and voice-leading table |
| `src/Practice.tsx` | Preset previews and ear training |
| `src/i18n.tsx`, `src/ModelNotes.tsx` | Runtime messages and bilingual model notes |
| `src/styles.css`, `src/views.css` | Layout, themes and presentation styles |
