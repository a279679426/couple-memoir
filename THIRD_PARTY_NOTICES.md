# 第三方组件

本项目基于 Sites / Vinext 应用脚手架。npm 依赖的名称、版本及解析信息见 package.json 和 pnpm-lock.yaml，各依赖按其各自许可证使用，不因项目 MIT 许可证改变。

保留的第三方许可证包括：

- scripts/vite/sites-vite-plugin.LICENSE
- vendor/shadcn-tailwind-4.13.0.LICENSE.md

再分发时请同时保留这些文件以及依赖要求的版权声明。


## 定制版纪念册与照片组件

- PhotoSwipe 5.4.4，Dmitry Semenov，MIT：public/vendor/photoswipe.LICENSE。
- StPageFlip / page-flip 2.0.7，Nodlik，MIT：public/vendor/page-flip.LICENSE。

分发资源来自 npm 官方发布包，版本、来源与包完整性记录见 public/vendor/manifest.json。两者随部署包本地提供，不加载外部 CDN。

LoveDiary-Timeline、SharedMoments、Love Page 等项目用于产品功能调研；本次没有复制其页面代码、图片、字体或私人内容。新展示层为本地实现。原 couple-home 业务代码沿用原 MIT 声明。

## 情侣飞行棋

选择并复用了 woniu9524/couple-flying-chess 的 `src/utils/gameLogic.ts`，固定提交 `1b8a45d13341c7c0bc0bd26afb39147877bc2bca`。螺旋路径、随机棋盘、骰子和终点反弹规则以本地脚本运行。源码保存在 `vendor/couple-ludo/gameLogic.ts`，来源与上游声明随交付包保留在 `public/vendor/couple-ludo-NOTICE.md` 和 `public/vendor/couple-ludo-README.md`。

上游 README 声明 MIT License，但当前固定版本未附完整 LICENSE 文件；商用公开分发前仍需向作者补齐完整许可及版权声明。未复制上游图片、默认任务库或 AI 服务；页面、主题管理、存档校验和日常任务为本站实现。该游戏为本浏览器同屏玩法，不提供异地联机。
