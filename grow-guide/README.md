# The Backyard Grow Guide

An interactive, single-file web app for a home cannabis grower to share the way he
actually does it — the strains he grows, his seed-to-jar routine, and the tips he
gives friends.

## Running it

There is no build step and no dependencies. Open `index.html` in any browser, or
serve the folder:

```bash
python3 -m http.server 8000 --directory grow-guide
# then visit http://localhost:8000
```

## What's in it

| Tab | What it does |
| --- | --- |
| **Strains** | Six strain cards (type, difficulty, flowering time, height, yield). Clicking one opens his personal take plus stage-by-stage notes for veg, flower and harvest. |
| **His Method** | A seven-stage timeline from germination to cure. Each stage expands into a tickable checklist, and a progress bar tracks the season. |
| **Grower's Tips** | A carousel of his short pieces of advice on watering, soil, training, curing and more. |

## Adding the grower's photo

Two ways, either works:

1. **Drop a file** named `grower-photo.jpg` into this folder — the page picks it up
   automatically on load.
2. **Click the avatar** in the header and pick an image. It is stored in the
   browser's `localStorage`, so it stays on that device only and is never uploaded
   anywhere.

Click the grower's name in the headline to rename it; that is saved the same way.

## Editing the content

All content lives in three arrays at the top of the `<script>` block in
`index.html`:

- `STRAINS` — one object per strain (`name`, `type`, `difficulty` 1–3, `blurb`,
  `flower`, `height`, `yield`, `take`, and a `stages` map)
- `STEPS` — the method timeline (`title`, `when`, `desc`, `checks`)
- `TIPS` — the quote carousel (`topic`, `quote`)

Add or edit entries there and the interface rebuilds itself; no other changes needed.

## Storage

Everything the app remembers — photo, name, checklist progress — is kept in
`localStorage` on the visitor's own device. There is no server and no analytics.

## A note on legality

Home cannabis cultivation is legal in some places, restricted in others, and a
criminal offence in many. This guide is written for personal home growing where
that is permitted. Check your local law, respect plant-count limits, and keep the
garden secure and away from minors.
