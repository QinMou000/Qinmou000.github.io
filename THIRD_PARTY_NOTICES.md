# 第三方代码与署名

## Swarm Rebuild / Swarm

- 本站文件：`themes/hexo-theme-coder 2/source/js/swarm-rebuild.js`，基于上游 `swarm-rebuild/swarm.js` 改编。
- 上游项目：<https://github.com/DhvanilPatel/swarm-cursors>（Swarm Rebuild），版本 1.2.0，commit `eef4b5e38dcfe30064d5272d8ce5ee738d855f80`（2026-11-11）。
- 上游作者：Dhvanil Patel。
- 原始动作设计：Swarm，作者 Joel Califa（<https://califa.github.io/swarm-site/>，源码 <https://github.com/califa/swarm-site>）。上游 README 说明光标、蜂群物理与重建编排大量改编自该站点。
- 上游许可状态：仓库内没有 LICENSE 文件。上游 README 原文写明：

  > None yet. The original Swarm site is published without a license and this project adapts parts of it, so please don't reuse this code without checking with Joel Califa as well.

- 本站改动：去除浏览器扩展的注入/截图依赖，增加按页面类型加载、加载完成后自动启动、`prefers-reduced-motion` 跳过、整屏背景装饰层烘焙、窄屏工具栏、键盘/读屏处理与 `pagehide` 清理；快照与重建核心逻辑来自上游。
- 使用风险：在获得上游作者与 Joel Califa 的明确许可前，请勿把本仓库整体作为开源项目再分发或用于商业用途；个人站点上线前也建议先向上游作者确认授权。若无法确认，可把主题 `_config.yml` 的 `swarm.enable` 设为 `false`，并移除 `source/js/swarm-rebuild.js`、footer 中的条件加载与署名。
