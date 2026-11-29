# AGENTS.md

## Hard rules

- Never build, run, or test anything. Verify by reading code only. There are no tests — never add any.
- Comments only when essential, and short.
- Keep it simple: if a library (stdlib or existing dep) can do it, use it instead of hand-rolling.
- Never shadow a variable declaration. Use descriptive names; no throwaway short names where a real name reads better.
- Use current Go idioms (module is on go 1.27: range-over-int, errors.AsType, min/max, ...).
- Design for speed and scale: minimize or eliminate allocations; hot paths reuse pooled buffers and avoid copies.

## Project shape

Portcullis holds Discord gateway connections and republishes raw events to bridges.
One binary, `cmd/portcullis`, which only wires things together; all logic is in `internal/`.

- `internal/shard` — shard manager + per-shard websocket loops; creates each `bridge.Event`
- `internal/gateway` — Discord protocol: opcodes, intents, identify, event filtering
- `internal/ws` — thin `coder/websocket` wrapper; `ReadFrame` reads frames straight into `framepool` buffers
- `internal/bridge` — registry, fanout, bounded queues; `bridge/jetstream` and `bridge/webhook` are the implementations
- `internal/httpserver` — ops endpoints (`/healthz`, `/readyz`, optional `/stats`) behind optional key auth
- `internal/build` — version/channel/commit, injected via ldflags; defaults mark dev builds
- `internal/config` + `internal/cfgtypes` — TOML loading, strict validation, `${ENV_VAR}` expansion
- `internal/state` — bbolt session/resume store at `data/state.db`
- `internal/framepool`, `internal/metrics`, `internal/observability` — pooled buffers, OTel metrics, OTel/Sentry wiring
- `docs/` is the Fumadocs (Astro) site — separate bun toolchain and its own `AGENTS.md`; follow that file for docs work
- `examples/disgo` is a separate Go module (own go.mod) showing a consumer; not part of this build, don't import or merge it
- `scratch*` / `notes*` are gitignored local playgrounds — leave them alone

## Memory model — get this wrong and the process dies

- Frames come from `internal/framepool`: size-classed sync.Pools (4KiB→4MiB). `Get` returns a `[:0]`
  slice to append into; `Put` recycles only exact pool capacities, anything else falls to the GC.
  Never keep a reference to pooled bytes after `Put`/`Release`.
- `bridge.Event` is refcounted (atomic). Shard creates it with 1 ref; `Fanout.Send` retains once per
  additional bridge and pushes the same event to every bridge queue.
- Contract for bridges: `Deliver` must call `e.Release()` exactly once on every path (success, error,
  drop). Missing or extra releases panic — intentionally fatal.
- Panics inside fanout/delivery are recovered and converted to fatal shutdowns (`FatalInvariant`).
  Don't add recover blocks that hide these.

## Fatal exits are the design

Identify budget too low at startup, a permanently dead shard, unexpected NATS loss, or a bridge
lifetime violation all terminate the process so the restart policy reacts. Never "fix" these by
swallowing the error or adding retries.

## Config

- Path is fixed: `data/config.toml` (no CLI flags). `data/config.toml.example` is the template;
  `data/.gitignore` ignores everything else in `data/`.
- Strict decode: unknown TOML keys fail startup. When adding config, update struct +
  `internal/config/validate.go` + the example file together.
- Secrets/URLs expand `${ENV_VAR}` (`cfgtypes.EnvSecret`; it redacts itself in logs and `%v`).
- New bridge type: implement `bridge.Factory`, register it in `cmd/portcullis/bridges.go`.
- Log through slog (context-aware variants); bridges get their logger from `bridge.Env` and can
  demand shutdown via `env.Fatal`.

## CI gates

Every PR runs gofmt, `go mod tidy -diff`, `go vet ./...`, a cross-compile to linux/amd64 + arm64
with CGO off, govulncheck, and golangci-lint (`.golangci.yaml`: bodyclose, errorlint, gosec, noctx,
perfsprint, prealloc, sloglint — pinned to `latest`, so new linter releases can surface findings).
Write code that passes by inspection: ctx on every HTTP request, closed response bodies, structured
slog, no `fmt.Sprintf` where `strconv` fits, preallocate slices of known length.

## Dev environment

`docker-compose.yml` provisions deps behind profiles: `nats` (NATS+JetStream, auth in
`nats-server.conf`), `metrics` (Grafana LGTM + GlitchTip), `core` (LGTM only). NATS is a hard
dependency of the jetstream bridge. Per the hard rules, don't start these yourself.

## Repo workflow

- `main` is the only canonical branch: every PR targets it and releases are tagged off it. Do work
  in `fix/` or `feat/` branches, and don't assume a locally checked-out branch (e.g. `dev`) is the
  integration target.
- PRs are squash merged and the PR title becomes the commit message, so titles must satisfy
  Conventional Commits (a workflow blocks otherwise). Use `!` or a `BREAKING CHANGE:` footer for
  breaking changes — release notes are generated from titles.
- Releases are automated (release-please + GoReleaser); never hand-edit the changelog or version
  files.
- Keep PRs focused: a bug fix and an unrelated refactor are two PRs.
- `README.md` documents runtime behavior (signals, retention, limits) — keep it in sync when
  behavior changes.
- `CONTRIBUTING.md` is the human-facing guide (it invites focused tests in PRs — the hard rule
  above still governs agent work).
