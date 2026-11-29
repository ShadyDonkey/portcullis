---
name: docs-sweep
description: Audit the docs site content (docs/content) against the codebase, propose structure changes and questions, then apply the approved fixes. Use only when explicitly asked to run a docs sweep or a full docs audit, not for editing a single page.
---

# Docs sweep

Audit every page under docs/content against the codebase, review how the docs are organized, and bring both in line.
Work in two phases. In phase 1, make no edits: produce the plan and questions below, then stop and wait. Phase 2 starts
only after the maintainer answers and says "go".

## Phase 1: plan (no edits)

1. Explore the codebase thoroughly before judging anything. Depth matters more than speed: a wrong callout costs more
   than extra reading. What the reader sees, does or decides sets the priority, but explore as far as you need to be
   sure. Cover at least:
    - Config: every struct and field, defaults, validation, env expansion, and where each value is actually used. Trace
      each key from its definition to the code that reads it. A key that is defined but never used is half done.
    - Behavior: the bridges, the filter, queues and limits, sessions and state, sharding and reconnect logic, startup
      and shutdown, and every error path. Read the real code paths, not only the types and comments.
    - Interfaces: HTTP endpoints and their responses, metrics names, log lines and error messages a reader will actually
      see, CLI flags, environment variables.
    - Packaging: the Dockerfile, compose files, entrypoint, release and CI workflows (published image name and tags,
      user, ports, volumes, paths), config.toml.example, README.
    - Evidence beyond the code: tests (they show intended behavior), TODO and FIXME comments, CHANGELOG and recent
      history, examples and sample consumers.
      Then read every docs page and check every claim against what you found: key names, defaults, limits, numbers,
      behavior, commands, endpoints, ports, paths, image names, error messages. Re-read and re-search whenever you need
      to confirm something. Stop exploring when every claim you are about to make has evidence.
      Before you call something a difference, a gap or half done, confirm it by tracing it in the code. Record the
      evidence (file path and symbol or line) for each one.
2. Plan output, in this order, short:
   a. Structure: the sidebar as it is now and as you propose it (two trees), then each change (merge, move, retitle,
   reorder, add, delete) with one line why.
   b. Outlines: for every page you would add or rewrite, its headings with one line each.
   c. Differences: per page, only claims that differ from the code: what the docs say, what the code does (with the file
   path and symbol as evidence), the proposed change.
   d. Gaps: things the code does that a reader needs and the docs never say, with the evidence.
   e. Trims: per page, wordiness, repeated explanations and AI-writing patterns, one line each. Do not quote everything.
   f. Anything else you noticed that makes the docs harder to use: dead ends, broken links, missing prerequisites,
   inconsistent terms, unclear titles.
   g. Questions for the maintainer: numbered, each with your recommended answer. Ask whenever meaning changes: removing
   or adding a fact, any page or sidebar change (merge, move, rename, delete, add, reorder; note the URL change), a
   docs/code disagreement, or code that is only half done (a config key that does nothing, a stub, a TODO). Include the
   evidence with each question. Never decide these yourself.
3. End with "Waiting for answers and go." If there are no questions, say so. Then stop.

## Phase 2: apply (after "go")

Apply the approved changes and the maintainer's answers. Wording trims and AI-pattern cleanups need no approval. Finish
with the final summary.

## Truth

- The code wins over the docs, config.toml.example, the README, comments and anything else. When in doubt, the code is
  the source of truth.
- Document only what the code does today. Never document planned features. Never write "coming", "not yet" or "currently
  unsupported".
- Check every claim against the code. If you cannot confirm one, put it in the questions. Never guess.
- Full sweep every run: every page, every time.

## Structure

The organization of the docs is in your remit. Propose changes without being asked.

- Order for the reader's journey: what it is, get it running, configure it, understand it, run it in production.
  Standalone pages (Getting started, Configuration, Changelog) sit in the ungrouped list at the top in that order,
  before the first group, with Changelog last in that list.
- Pages that cover the same ground merge. A page that mostly points to other pages is a candidate to merge or delete.
- A page sits where its reader would look. Anything about running it (deploying, scaling, monitoring, upgrading) belongs
  under Production.
- Group and page titles are plain words naming what is inside. Retitle any that a newcomer would not understand.
- When a group holds several things of one kind (like bridges), it has an overview page that explains the concept once:
  what it is, how to choose one, how it behaves. The individual pages assume it and do not repeat it.
- Concept pages (like how it works) explain the mental model in plain language, in the order a newcomer needs it, and
  only the internals that change what the reader does or chooses. Judge whether each needs a rewrite, not only whether
  it is accurate.
- Configuration page: only what applies to every setup. Per-bridge config lives only on its bridge page, with a short
  example and the key table at the bottom. Configuration links to it and does not repeat it.
- Say each thing once, on the page where it belongs, and link to it from elsewhere.
- Add a page only when a topic has real content and no home. Prefer extending an existing page. Delete dead pages (topic
  gone from the code, or fully covered elsewhere). When a page is added, moved or deleted, update meta.json and every
  link that points to it. Changing URLs is fine.
- Bridges are equals. No bridge is the default story. A new bridge in the code means a new page with the same shape as
  the others.
- A page opens with one or two sentences saying what it is and when you need it. No "this page covers".

## Getting started

Hold this page to a higher bar.

- One path to a running result, the shortest. No choices: pick the primary option and link out for alternatives. Show at
  most one bridge and link to the bridges overview for the rest.
- List the prerequisites up front in one short list: what the reader needs installed and prepared. Make no other
  assumptions.
- Every command, image name and tag, mount, path, port, user and env var must match the Dockerfile, compose files,
  entrypoint and release workflow exactly. Check each one.
- One complete config file the reader saves as is, not fragments they have to combine.
- Leave out anything not needed to get running (shard tuning, optional keys).
- End with how to tell it works (what the logs show, the health endpoint if it is on), then the next steps.
- Every sentence either tells the reader to do something or gives a fact they need to decide. Cut the rest.

## Style

- Audience: developers who run a Discord bot. They know their language and Discord basics. They do not know NATS or
  Gateway internals. Keep it simple: tell them what they need to do the task, and leave internals out unless they change
  what the reader does.
- Voice: plain and direct, addressed to "you", short sentences, a little personality where it fits (dry, never cute, at
  most a line or two on a page). Be terse. Cut every sentence that changes nothing the reader does or understands.
- No em dashes. Plain words. No corporate words (contract, leverage, robust, seamless, ecosystem). One term per concept,
  used everywhere (for example "bridge", never connector or sink).
- Avoid common AI-writing patterns. They signal vagueness, so fix the vagueness by stating the specific fact from the
  code (a number, a key, a behavior), not only the wording:
    - importance and legacy words: pivotal, crucial, key (as an adjective), testament, landscape, tapestry, vibrant,
      delve, underscore, showcase, foster, enhance, intricate, meticulous, "plays a vital role", "stands as"
    - "serves as", "stands as", "features", "offers", "boasts" where "is" or "has" works
    - "-ing" phrases tacked onto sentence ends ("...ensuring reliability", "...highlighting X")
    - "not just X, but Y" and "not X, but Y" setups
    - triplets used for show, and synonym-swapping for the same thing
    - vague authority: "best practice", "experts recommend", "many users"
    - signposting and hedging: "it's important to note", "worth noting", "keep in mind", "in this section we will"
    - closing summaries: "In summary", "Overall", a last sentence that restates the paragraph
    - chat leftovers: "Certainly", "Here is", "Let's dive in", "I hope this helps", offers of more help
    - formatting tells: bold phrases for emphasis, bullets that start with a bold lead-in and a colon, Title Case
      headings (use sentence case), small tables where a sentence would do, emoji
    - transitions like Additionally, Furthermore and Moreover as sentence openers

## Hard limits

- Edit only docs/content (MDX pages and meta.json). Never touch docs/src (styling, components, layouts, config), the
  homepage, Go code, README, config.toml.example or CHANGELOG.md. The changelog page's content is generated: leave it
  alone, but its position in meta.json is yours to propose.
- Components: remove existing Glance (stat strip) usage and fold anything that matters into the prose or a table. Use
  Flow at most once per page, only where it explains a sequence. Callouts only for real warnings (type warn) or one
  short note, never as decoration. Do not edit the components themselves. Keep existing code fence conventions (language
  tag, title).
- Never run anything: no build, tests, scripts, dev server or link checker, and never load the website. Reading and
  editing files only.
- No em dashes anywhere.

## Final summary

Short: pages changed, added, moved and removed, answers applied, and anything left open.
