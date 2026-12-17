# 就是玩！

一个无需登录、打开即用的「口袋游乐场」。使用 Vue 3、TypeScript、Vite、Vue Router、Pinia，包含 4 个解压小游戏和 4 个常用工具，新增童年记忆玩具合集与答案之书。所有数据仅保存在访客自己的浏览器 localStorage 中。

## 本地运行

建议使用 Node.js 24。

```bash
npm ci
npm run dev
```

开发服务器会输出本地访问地址，默认 base 为 `/just-play/`。

```bash
npm run typecheck  # Vue / TypeScript 严格类型检查
npm test           # Vitest 单元测试
npm run build      # 类型检查 + 生产构建，输出到 dist/
npm run preview    # 预览生产构建
```

### 端到端测试

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

Playwright 会启动 `vite preview`，在 `http://127.0.0.1:4173/just-play/` 上验证生产版本。测试覆盖八个功能导航、持久化、主要交互、视觉基线和 360px 移动视口。

如果本机 Chromium 的回环网络受到限制，可在 Bash 中使用静态产物模式；它直接通过请求拦截加载真实 `dist`，不会启动预览服务：

```bash
PLAYWRIGHT_OFFLINE=1 npm run test:e2e
```

## 修改部署 base

仓库名默认假定为 `just-play`。如果仓库名不同，只需修改 `src/config/app.ts`：

```ts
export const appBase = '/你的仓库名/'
```

Vite 构建、Hash Router 和 favicon 都使用该配置，不需要逐个修改资源路径。

## 部署到 GitHub Pages

1. 在 GitHub 创建一个名为 `just-play` 的空仓库。
2. 在项目目录执行（以下为说明命令，开发过程未自动执行）：

   ```bash
   git init -b main
   git add .
   git commit -m "feat: 完成就是玩口袋游乐场"
   git remote add origin https://github.com/<用户名>/just-play.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 设为 **GitHub Actions**。
4. `.github/workflows/deploy.yml` 会在 `main` 分支 push 后自动执行类型检查、单元测试、构建和部署，也支持 **Actions → Deploy to GitHub Pages → Run workflow** 手动触发。
5. 部署完成后访问：`https://<用户名>.github.io/just-play/`。工作流的 `github-pages` environment 也会输出实际地址。

路由使用 `createWebHashHistory`，直接刷新二级页面不会要求 Pages 提供 SPA rewrite。

## 数据与功能边界

- 主题、静音、独立震动、展示字体、收藏、最近使用、分组导航、木鱼累计计数、点击器最高分、番茄钟状态、便签、随机决定历史、答案翻阅历史与童年玩具次数均只保存在当前浏览器。
- localStorage 数据使用 `just-play:` 前缀、schema 版本号和结构校验；损坏数据会安全回退，写入失败会显示全局提示。
- 设置中可二次确认后清除本应用的全部本地数据。
- 番茄钟刷新后可恢复运行状态；通知需用户主动授权，浏览器关闭后不能保证通知。
- 标题使用本地站酷小薇 OFL 字体子集（约 21KB），可在设置中整体关闭；许可证见 `public/JustPlayDisplay-OFL.txt`。
- 本站没有账号、云同步、付费、服务器接口或数据库。
- GitHub Pages 只托管静态文件，不能运行 FastAPI、数据库或其他后端进程。

## 性能说明

八个功能均通过路由动态导入，首屏不打包加载其页面代码；音频只在用户操作后初始化，并支持全局静音、`prefers-reduced-motion` 和页面隐藏时停止自动敲击。LCP < 2 秒、交互 < 100ms、动画 60 FPS 是持续优化目标，不代表所有环境均已达成。M5 的本地静态产物采样为 LCP 264ms、交互事件最高 32ms；采样条件与限制详见 `PLAN.md`，不能视为 4G 或真实用户指标。