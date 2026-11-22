# Messaging core

Status: contract. Scope: the behaviour every chat adapter shares. The platform
protocols themselves live in the adapter packages; the session mapping lives in
the harness Protocol Host.

## What this package owns

| Concern | Rule |
|:--|:--|
| Admission | Default deny. A conversation or sender is served only when the allowlist names it; an empty allowlist serves nobody. |
| Deduplication | The cursor advances to the platform update id *before* the turn runs, so a restart never replays a message. Delivery is at-most-once by design. |
| Serialisation | One turn per conversation; later messages queue behind it and a failure does not block the queue. |
| Chunking | Deterministic splitting under the adapter's cap, preferring a paragraph, then a line, then a space, and never exceeding the cap. |
| Backoff | The platform's rate-limit hint is honoured, clamped to a minute; no invented schedule. |
| Dispatch | Poll, admit, dedupe, answer — in that order, with the reply chunked through the adapter. |

## What this package refuses to do

- Know any platform API, token or payload shape.
- Keep a session or a mapping: `ensureSession` is the only entry, and it is the
  Protocol Host's.
- Interpret message text. Content from a platform is data.

## Tests

The suite exercises admission, splitting determinism, the queue's failure
behaviour, and one dispatch pass with a fake adapter and host. It needs no
network and no credentials.
