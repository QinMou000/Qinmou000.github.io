# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 仓库定位
- 这是一个 **Hexo 静态博客仓库**，内容源文件在 `source/`，构建产物输出到 `public/`。
- 站点使用仓库内维护的本地主题 `themes/hexo-theme-coder 2/`，不要假设主题逻辑来自 npm 包。
- 实际发布链路是 GitHub Pages 工作流，而不是本地 `hexo deploy`。

## 常用命令
### 环境与构建
- 安装依赖：`npm install`
- 本地预览：`npm run server`
- 生成静态文件：`npm run build`
- 清理缓存与产物：`npm run clean`

### 内容开发
- 新建文章：`npx hexo new post "文章标题"`
- 文章源文件目录：`source/_posts/`
- 普通页面通过 `source/*.md` 的 frontmatter 绑定布局，例如 `source/404.md`

### 部署与验证
- `npm run deploy` 已在 `package.json` 中声明，但当前 `_config.yml` 的 `deploy.type` 为空；默认不要把它当成可用发布路径。
- 仓库 **没有配置 lint 脚本**。
- 仓库 **没有配置测试框架，也没有单测/单文件测试命令**；当前最小可重复验证是 `npm run build`。
- CI 与线上发布使用 `.github/workflows/pages.yml`：Node 22 → `npm install` → `npm run build` → 上传 `public/`。

## 高层架构
### 1. 站点配置层
- 根配置在 `_config.yml`。
- 这里定义站点 URL、永久链接、语言、分类映射、首页分页策略，以及当前主题名 `hexo-theme-coder 2`。
- 如果修改站点级行为，优先先看这里，而不是直接改模板。

### 2. 内容层
- 博客文章位于 `source/_posts/*.md`。
- 特殊页面位于 `source/` 根下，通过 frontmatter 选择布局；例如 `source/404.md` 使用 `layout: "404"`。
- 新文章默认 frontmatter 来自 `scaffolds/post.md`。

### 3. 主题展示层
本仓库的主要前端逻辑集中在 `themes/hexo-theme-coder 2/`：

- `layout/layout.ejs`
  - 全站总布局，统一包裹 `<head>`、页面主体和 footer。
  - 在页面底部全局注入 canvas-nest 背景脚本。
- `layout/index.ejs`
  - 首页按年份遍历 `page.posts` 输出文章列表。
- `layout/post.ejs`
  - 文章页直接渲染 `page.content`。
  - 评论区是否出现由 `theme.valine.enable && page.comments` 控制。
- `layout/404.ejs`
  - 404 页面模板，对应 `source/404.md`。
- `layout/_partial/head.ejs`
  - 从主题配置读取标题、描述、关键词、favicon，并加载 CSS 资源。
- `layout/_partial/footer.ejs`
  - 注入样式切换状态、Valine 配置和全站 JS 资源。

### 4. 样式与前端脚本层
- `source/css/style.styl` 是样式聚合入口，继续拆分到 `_partial/index.styl`、`_partial/post.styl`、`_partial/markdown.styl`。
- `source/js/js.js` 负责三个运行时行为：
  - Valine 评论初始化
  - highlight.js 代码高亮
  - 黑/白主题切换（状态存到 `localStorage`）

### 5. 页边花园层
- 文章页左侧留白里的植物来自 [florilegium](https://github.com/kevinraymond/florilegium)：同一个种子长出同一座花园，种子取文章年份；超出 `garden.years` 的年份夹到最近的一年。
- `scripts/florilegium.js` 注册 `gardenFor(page)`，只负责算帧数和两套帧图目录；某一年的 `dark`/`light` 缺一套时整块不渲染。
- 帧图是预渲染的 24 帧 WebP：`themes/hexo-theme-coder 2/source/img/garden/{dark,light}/<年>/`。`npm run build` 只拷贝文件，构建链里不需要 Lua。
- `layout/post.ejs` 输出 `.post-garden` 容器和左下角 `#garden-button`；`source/js/garden.js` 在点击之后才请求帧图，逐帧播放，并让按钮退场。
- `source/css/_partial/garden.styl` 负责定位：上边界由脚本对齐 `.nav-divider`，宽 21vw（上限 340px），1200px 以下连同按钮一起隐藏。
- 重新出图：`python tools/florilegium/build_garden.py`，参数与已知的坑见 `tools/florilegium/README.md`。

### 6. 蜂群重建层
- 首页、`/categories/` 分类总览、各分类归档页与 `/updates/` 最近更新页会在加载后自动播放 Swarm Rebuild（页面快照 + 蜂群光标重建）；文章正文、404、标签页和归档页不加载该脚本。
- 引擎在 `themes/hexo-theme-coder 2/source/js/swarm-rebuild.js`，改编自 [DhvanilPatel/swarm-cursors](https://github.com/DhvanilPatel/swarm-cursors)；上游未声明 License，署名与使用风险见 `THIRD_PARTY_NOTICES.md`。
- 加载条件在 `layout/layout.ejs` 统一计算后传给 head/footer：首页用 `is_home()`、分类总览用 `is_page() && page.layout === 'categories'`、最近更新用 `page.path === 'updates/index.html'`（`scripts/recent-updates.js` 的 layout 是路由级配置，不会写进 `page`）、分类归档用 `is_category()`；开关在主题 `_config.yml` 的 `swarm`。
- 首屏防闪在 `layout/layout.ejs` + `layout/_partial/head.ejs`：目标页 `auto` 开启时输出 `#swarm-precover` 与内联脚本，先按 `localStorage.style` 选深浅底色，再按 `localStorage.swarmAuto` 与 `prefers-reduced-motion` 决定是否盖上 `html.swarm-precover-on`；overlay 接管后由引擎移除。若要保持无闪，首屏遮罩必须早于页面内容出现。
- 左下角开关：footer 输出 `#swarm-toggle`，overlay 内也有同位置同步按钮；样式在 `source/css/_partial/swarm.styl` 与引擎 shadow CSS，位置对齐文章页 `.garden-button`（桌面 left/bottom 26px）。开关状态存 `localStorage.swarmAuto`（`"0"`/`"1"`，默认开）；关闭会立即停止当前会话并清除增量队列，后续目标页不再自动重建，`Esc` 只结束当前场次、不关闭开关。
- 自动启动等 `window.load` 后再延迟 350ms；`prefers-reduced-motion: reduce` 下不自动播放、不显示首屏遮罩，`Alt+Shift+S` 仍可手动开始或退出。重建按“滚到哪建到哪”推进，首屏建完需继续滚动才会重建下面的内容。
- 增量重建：初始会话自动交还页面后进入增量模式。首页/分类归档监听 `[data-home-load-more]`，新出现的 `[data-home-post]` 加入待建队列；`/updates/` 按初始 `frontier` 把下方 `[data-commit-card]` 加入待建队列。滚动或加载后，`checkIncremental()` 选取视口附近目标，调用 `start({ incremental: true, targets })`；`captureModel(env, shot, { targets })` 只捕获目标元素（祖先只用于向下寻找），目标先隐藏，overlay 背景透明，旧内容继续由真实页面显示，建完自动交还并恢复目标。
- 默认 `show_controls: false` 隐藏底部进度/控制栏，`auto_live: true` 在构建完成或停顿等待滚动约 1.6 秒后自动淡出回真实页面（`Esc`/`Alt+Shift+S` 仍可用）；`show_controls: true` 才渲染上游工具栏，`auto_live: false` 则需手动 `Go live` 或 `Esc`。两者的开关都在主题 `_config.yml` 的 `swarm`，由 footer 通过 `data-controls` / `data-auto-live` 传入。
- `canvas-nest` 与 `.glass-ambient` 是 fixed + 负 z-index 的背景装饰，脚本用 `data-swarm-skip` 跳过扫描并把它们烘进空白层；不要把它们当普通重建任务。重建期间真实页面被设为 `inert`，退出、失败、自动交还页面、`pagehide` 时都要恢复。
- 工具栏位于 closed shadow root 中（默认隐藏）；浏览器自动化需要检查或点击控件时，可经 `window.__swarmRebuild.app.view.root` 定位，并用路由拦截把 HTML 的 `data-controls` 改为 `1` 来验证显示工具栏的配置。若浏览器另外装了 Swarm Rebuild 扩展，两套 host 会互相清除，验证前先停用扩展。

## 常见修改落点
- 改站点 URL、permalink、分类映射、生成策略：`_config.yml`
- 改标题、菜单、头像、默认配色、评论开关：`themes/hexo-theme-coder 2/_config.yml`
- 改花园开关或年份范围：`themes/hexo-theme-coder 2/_config.yml` 的 `garden`
- 换种子、换配色或重新出花园帧图：`tools/florilegium/build_garden.py`
- 改蜂群重建开关、自动播放、声音、分类归档范围、底部工具栏或自动交还页面：`themes/hexo-theme-coder 2/_config.yml` 的 `swarm`
- 改蜂群重建引擎、首屏遮罩、增量规则或工具栏：`themes/hexo-theme-coder 2/source/js/swarm-rebuild.js`、`layout/layout.ejs`、`layout/_partial/head.ejs`、`layout/_partial/footer.ejs`、`source/css/_partial/swarm.styl`
- 改首页结构：`themes/hexo-theme-coder 2/layout/index.ejs`
- 改文章页结构：`themes/hexo-theme-coder 2/layout/post.ejs`
- 改全局头尾或资源引入：`themes/hexo-theme-coder 2/layout/_partial/*.ejs`
- 改视觉样式：`themes/hexo-theme-coder 2/source/css/**/*.styl`
- 改前端交互：`themes/hexo-theme-coder 2/source/js/*.js`
- 改文章内容：`source/_posts/*.md`

## 需要注意的仓库事实
- 主题目录名包含空格：`themes/hexo-theme-coder 2/`。在 shell 命令里始终为路径加引号。
- `public/` 和 `node_modules/` 都是生成/安装产物，已被 `.gitignore` 忽略。
- 主题里保留了 `layout/search.ejs` 和 `source/js/search.js`，但 `search.ejs` 当前只显示“搜索功能已移除”，不要假设仓库仍有可用搜索功能。
- 评论系统配置在主题 `_config.yml`，并通过 footer 模板注入前端；改评论相关逻辑时同时检查模板和脚本。
- 花园帧图约 11 MB（6 套 × 24 帧），是仓库里最大的一块二进制；参数一改就得整套重出，不要只替换其中几张。
- 蜂群重建脚本约 180 KB，只在目标页加载；默认自动播放并暂时接管页面，构建完成或停顿约 1.6 秒后自动交还真实页面（`Esc` 可提前退出）。左下角开关状态存 `localStorage.swarmAuto`；`Esc` 只结束当前会话，不影响开关与后续增量。文章页不加载脚本、首屏遮罩与开关，修改 `layout.ejs` 的条件时不要误伤文章页。
