---
description: "The platform-agnostic messaging core for Astra Harness: admission (allowlist, default-deny), deduplication, chunking, the outbound queue with retry and backoff, and the two loop shapes."
kind: "package-reference"
---

# astra-dsh-messaging-core

English | [中文](README.zh.md)

## Summary


The platform-agnostic messaging core for Astra Harness: admission (allowlist, default-deny), deduplication, chunking, the outbound queue with retry and backoff, and the two loop shapes (gateway and polling).

Platform adapters are thin translation layers that feed events in and ship messages out; one adapter per platform, official APIs only — personal-account automation is out of scope by policy.

The toolchain is the distribution manifest: `guix shell -m ../astra-harness/.guix/manifest.scm`.

See `docs/design/` for the contract (English and Chinese).
## Table of Contents

## Dev Note

Build and test with the repository's standard workflow (`pnpm run build`, `pnpm run test`); see `AGENTS.md` for the loop.

## Model Experience

This package defines no model-facing surface: it moves messages between a platform and the harness, and the model sees them only as the conversation they become.

## Known Limitations and Deferred Work

- **Credentials come from the environment** — no token reaches a profile, a log line, or a decision record.
- **Official APIs only** — personal-account automation is out of scope by policy.
- **Adapters are separate packages** — this core carries no platform code; each adapter is its own package.
