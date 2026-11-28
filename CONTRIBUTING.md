# Contributing

Portcullis is a Discord gateway passthrough that is designed to own the websocket connections for a single bot and
republish the events configured to destinations via bridges. That is its sole purpose, it's not designed to load
balance, modify the payload, or anything else. It gets the event from point A to point B, C, D, and so on.

## Before you start

It's best to open an issue or chat with us in [Discord](https://discord.gg/TeqtQ67HMY) before getting started on a PR
just so you don't accidentally waste your time or build something that conflicts with the goal of Portcullis.

## AI usage and when it's allowed

AI tools have been crucial in the development of Portcullis, as outlined in the README, and you're welcome to use them
within reason outlined below.

### Issues

While we don't discourage AI assistance throughout the process, if your actual issue is AI generated it will be
evaluated with bias and may be outright ignored. AI is a tool to assist developers, not create slop.

### Pull Requests / Contributions

If you used AI at all, say how in the PR. This is just so we know which models are being used and how they're being used.

If the PR is entirely AI generated you **MUST** include all info such as the harness, models, and any other relevant
info in the PR. AI generated PRs can be closed with prejudice at any point, we do not have to provide a reason. 

## Development setup
You'll need:
- Go 1.27 or newer (version is pinned in `go.mod`)
- Docker, optional if you want the out of the box NATS, LGTM, and GlitchTip
- A Discord bot token. Use a throwaway bot in a test server.
- A bridge setup, simply webhook script using Bun provided below.

### Bun webhook script
```typescript
const server = Bun.serve({
  port: 5555,
  async fetch(req) {
    console.log(req);
    console.log(await req.json());
    return new Response("ok");
  },
});

console.log(`Listening on ${server.url}`);
```

#### `data/config.toml` entry
```toml
[bridges.webhook]
enabled=true
url="http://localhost:5555"
event_in_path=false
```

### Getting rolling
```shell
git clone https://github.com/ShadyDonkey/portcullis.git
cd portcullis
cp data/config.toml.example data/config.toml
```

Portcullis always loads `data/config.toml`. The path can't be overridden, and a missing file or an unknown key is a 
startup error. Session state is stored in `data/state.db` by default. Both are in `.gitignore`.

### Local services

`docker-compose.yml` defines optional services behind profiles, so you only start what you need:

```sh
# NATS with JetStream, for the jetstream bridge
docker compose --profile nats up -d

# Grafana (OTLP) and GlitchTip (Sentry-compatible)
docker compose --profile metrics up -d
```

The `core` profile starts just the Grafana stack. The compose secrets are for local development only.

## Checks
Various workflows in `.github/workflows` run on every PR. While it's recommended to use GoLand which should handle most
of this for you, you can optionally run it yourself.

## Branches
Only one branch exists, that's the `main` branch. All releases are tagged off this branch and every PR targets this
branch. Only complete features or fixes should be merged to `main`. 

Ideally any work will happen in `fix/` or `feat/` branches.

## Tests
As of right now, Portcullis does not have a test suite. There's no rule against it and if you would like to add a 
focused test in your PR it's encouraged. 

## Commits and PRs
PRs are squash merged and the PR title becomes the commit message. We have a `Lint PR` workflow that validates the title
against [Conventional Commits](https://www.conventionalcommits.org/), so the PR can't merge until it passes.

Release notes and version bumps are generated from these titles, so vague titles are discouraged. Use `!` or a 
`BREAKING CHANGE:` footer for breaking changes.

Keep PRs focused on one change. A bug fix and an unrelated refactor should be two PRs. If required, we can use [Stacked
PRs](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-stacked-pull-requests).

## Releasing

Releases are automated, so you don't need to do anything for them. Merges to `main` feed release-please, which keeps a 
release PR open with the changelog and version bump. Merging that PR tags the release, and GoReleaser builds the 
`linux/amd64` and `linux/arm64` binaries and the container image on `ghcr.io/shadydonkey/portcullis`. 

Versions stay on v0.x until Portcullis is fully stable. Don't edit `CHANGELOG.md` or the version files by hand.

## Reporting bugs

Open an issue with:

- What you expected and what happened instead
- Your Portcullis version, Go version, and how you're running it (binary or container)
- Your config with the bot token, NATS credentials, and any API keys removed
- Relevant logs, with secrets removed

Please don't paste real bot tokens into issues or PRs. If you've done it by accident, reset the token in the Discord 
developer portal right away.

## Security

If you've found a vulnerability, don't open a public issue. Report it privately through GitHub's security advisories on 
the repository, and we'll work out a fix and disclosure with you.

## License

Portcullis is licensed under [AGPL-3.0](LICENSE). By contributing via PRs, issues, or in any other manner you agree that 
your contributions will be released under the same license.