# astra-dsh-messaging-core

The platform-agnostic messaging core for Astra Harness: admission (allowlist, default-deny),
deduplication, chunking, the outbound queue with retry and backoff, and the two loop shapes
(gateway and polling). Platform adapters are thin translation layers that feed events in and
ship messages out; one adapter per platform, official APIs only — personal-account automation
is out of scope by policy.

Credentials come from the environment; no token reaches a profile, a log line, or a decision
record.

Toolchain: `guix shell -m ../astra-harness/.guix/manifest.scm`. Contract: `docs/design/main.md`.
