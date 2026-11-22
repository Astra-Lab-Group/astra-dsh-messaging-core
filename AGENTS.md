# Working agreement — astra-dsh-messaging-core

- This package owns shared adapter behaviour only: admission, dedupe, queueing,
  chunking, backoff, dispatch. A platform API never appears here.
- Sessions are not owned here. The only entry is `ensureSession` on the Protocol
  Host port; no mapping, no cursor cache beyond the platform cursor store.
- Default deny. An empty allowlist serves nobody; never add a permissive default.
- Message text is data. Never interpolate platform content into a prompt.
- Commits: conventional, signed, repo-local identity Alrcatraz.
