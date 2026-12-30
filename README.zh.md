---
description: "Astra Harness 的平台无关消息核心：准入（白名单、默认拒绝）、去重、分块、带重试与退避的出站队列，以及两种循环形态。"
kind: "package-reference"
---

# astra-dsh-messaging-core

[English](README.md) | 中文

## 概述


Astra Harness 的平台无关消息核心：准入（白名单、默认拒绝）、去重、分块、带重试与退避的出站队列，以及两种循环形态（网关与轮询）。

平台适配器是薄翻译层，只负责把事件送进来、把消息送出去；每个平台一个适配器，只用官方 API——按策略排除个人账号自动化。

工具链就是发行版清单：`guix shell -m ../astra-harness/.guix/manifest.scm`。

契约见 `docs/design/`（中英双语）。
## 目录

## 开发备注

用仓库的标准工作流构建与测试（`pnpm run build`、`pnpm run test`）；循环流程见 `AGENTS.md`。

## 模型体验

本包不定义面向模型的表面：它在平台与 harness 之间搬运消息，模型只在消息所成为的对话里看到它们。

## 已知限制与延后工作

- **凭据来自环境变量** — 任何 token 都不会进入 profile、日志行或决策记录。
- **只用官方 API** — 按策略排除个人账号自动化。
- **适配器是独立包** — 本核心不含平台代码；每个适配器都是自己的包。
