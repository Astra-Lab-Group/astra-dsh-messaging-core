# astra-dsh-messaging-core

The platform-agnostic messaging core for Astra Harness: admission (allowlist, default-deny),
deduplication, chunking, the outbound queue with retry and backoff, and the two loop shapes
(gateway and polling). Platform adapters are thin translation layers that feed events in and
ship messages out; one adapter per platform, official APIs only — personal-account automation
is out of scope by policy.

Credentials come from the environment; no token reaches a profile, a log line, or a decision
record.

Toolchain: `guix shell -m ../astra-harness/.guix/manifest.scm`. Contract: `docs/design/main.md`.

---

## 中文摘要

Astra Harness 的平台无关消息核心：准入（白名单、默认拒绝）、去重、分块、带重试与退避的出站队列，以及两种循环形态（网关与轮询）。平台适配器是薄翻译层，只负责把事件送进来、把消息送出去；每个平台一个适配器，只用官方 API——按策略排除个人账号自动化。凭据来自环境变量，任何 token 都不会进入 profile、日志或决策记录。
