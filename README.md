# 两人之间 · 互动纪念册

**简体中文** · [English](README.en.md) · [项目详情](https://a279679426.github.io/couple-memoir.html)

## 怎么把合照和故事按年份排成翻页纪念册？

将合照、故事和心愿编成可翻阅的双人纪念册。按年份组织篇章，照片和文字共用同一条回忆记录。

```mermaid
flowchart LR
  A["照片与故事"] --> B["回忆记录"] --> C["年份篇章"] --> D["翻页阅读"]
```

## 验证数据规则

用 Node.js 22.18+ 测试数据层。打开 `client.config.example.json`，查看每份交付包可独立设置的字段。

```sh
node --test tests/home-domain.test.mjs
```

先检查 10 项基础测试。再对照 `public/memoir.js` 和管理入口，追踪一张封面照片如何关联到故事和分册。

## 使用说明

10 项数据逻辑测试通过。 独立构建缺少配置模板、游戏逻辑源码及 public/vendor/ 资源。

完整构建还需要 `vendor/couple-ludo/gameLogic.ts`、`public/vendor/` 和 `deploy/node/environment.example`。恢复对应版本并运行 `pnpm run build:node` 后才能执行 `pnpm run test:memoir`。

## 相关文件

[client.config.example.json](client.config.example.json) · [public/memoir.js](public/memoir.js) · [scripts/build-node.mjs](scripts/build-node.mjs) · [scripts/package-client.mjs](scripts/package-client.mjs) · [许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
