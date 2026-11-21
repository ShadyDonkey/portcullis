# Portcullis documentation site

This folder is the documentation site for Portcullis, built with Astro and Fumadocs. It is a fully static build deployed to GitHub Pages.

`docs/` is an isolated Bun workspace: it has its own `package.json` and `bun.lock`, and the Go module ignores it entirely.

## Commands

Run these from `docs/` with Bun:

```bash
bun run dev          # start the dev server
bun run build        # build the static site to dist/
bun run preview      # serve the built site from dist/
bun run types:check  # regenerate types and run tsc
bun run lint         # run oxlint
```

Content lives in `content/docs/`. Pages are MDX files; each folder can carry a `meta.json` that sets the sidebar order.

## Writing docs

Write like a blunt dev writing a good README. Verify every factual claim against the Go code (or
`data/config.toml.example`) before writing it, and put the sources in your report, never in the shipped MDX.

Voice rules:

- Direct, plain words, second person, present tense. Contractions are fine.
- Lead with what the reader can do or what happens. Code and diagrams first, explanation second.
- Short paragraphs, varied sentence length, concrete examples over abstractions.
- Average sentence under 18 words. At most 250 words of prose per concept or bridge page, 200 for Getting started.
- One-sentence intro at most. No closing paragraph. No jokes in docs pages (the homepage footer line stays).
- No file:line references or source comments in shipped MDX.
- No em dash or en dash anywhere: MDX, Astro, README, descriptions, titles, OG text, comments. Rewrite instead.
- Tables for keys only. Headings can be tasks or questions.

Banned: contract, semantics, guarantees, mechanism, scenario, leverage, utilize, ensure, facilitate, robust,
seamless, comprehensive, streamline, best practices, in order to, it is important to, note that, the following, in
this section, as mentioned, "not just X but Y", rhetorical questions, three-item lists by reflex, bold lead-ins on
bullets. Never write "not available", "coming", "planned", "yet", or a v0.x callout. The only mention of pre-1.0
is the Upgrading page.

Never document any bridge other than `jetstream` and `webhook`.
