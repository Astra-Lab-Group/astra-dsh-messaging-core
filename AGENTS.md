# AGENTS.md — astra-dsh-messaging-core

## Scope

The platform-agnostic messaging core of the Astra harness: admission
(allowlist, default-deny), deduplication, chunking, the outbound queue with
retry and backoff, and the two loop shapes — gateway and polling. Published as
`@astra-lab-group/astra-dsh-messaging-core`.

Out of scope, deliberately: any platform-specific code. Every adapter is its
own package and this core carries none of them.

## Working style

- `npm run build` compiles; `npm run typecheck` checks without emitting;
  `npm test` runs the suite.
- Changes go to `development`. `main` takes pull requests only; a release is a
  tag on `main` whose version matches `package.json`.
- `README.md` / `README.zh.md` stay paired: after restructuring headings, run
  `python3 scripts/check-pairing.py --write` to re-record.
- The toolchain is declared, not discovered: every gate runs through
  `sh scripts/ci/intoolchain.sh <command>`, which resolves `pnpm`, `node` and
  `python` from `.guix/manifest.scm` at the commit `.guix/channel-pin` names.
- Credentials come from the environment; no token reaches a profile, a log
  line, or a decision record.
