# 情侣回忆录定制交付 / couple-memoir

简体中文 · [English](README.en.md)

**把双方提供的图文整理成可独立部署的回忆录。**

Deployable personalized memoir application.

源码围绕模板、数据模型、后台和部署流程组织。

## 项目入口

[package.json](package.json)

## 当前范围

源码快照用于开发，客户内容由部署方独立持有。

---

<!-- catalog-intro-end -->
## 两人之间 · 情侣网站定制交付版

每对情侣独立部署，包含内容管理与外观定制。基于 MIT 许可的 couple-home 改造，保留原作者版权及第三方声明。

- 产品范围：[商业版本说明](docs/商业版本说明.md)
- 使用方法：[客户使用说明](docs/客户使用说明.md)
- 交付流程：[部署与交付](docs/部署与交付.md)

开发：Node.js >=22.18，pnpm 11.25.0。`pnpm install --frozen-lockfile`，`pnpm run build:node`，`pnpm run test:node`，`pnpm run test:commercial`。

独立交付：`node scripts/package-client.mjs --config client.config.example.json --output outputs/client-template`。运行包不需要 node_modules，首次由客户设置密码。

本地预览可使用 `PORT=3001 APP_ORIGIN=http://127.0.0.1:3001 pnpm run start:node`。正式客户数据应配置为部署目录之外的持久路径。

## 纪念册融合版 v2

已集成本地 PhotoSwipe 与 StPageFlip，重做合照首页、图文篇章和四项导航。运行 `pnpm run test:memoir` 验证新增媒体关联与恢复流程。验收见 [纪念册融合版验收](docs/纪念册融合版验收.md)。
