# 童年记忆玩具合集 · 动画拟真化整合计划

本项目唯一计划文档，其他临时计划一律合并到此，不另立分散计划。

## 背景与问题定位

`src/views/games/ChildhoodView.vue` 三个玩具的动画均为"贴图级"运动，缺乏真实物理结构：

- F-COPTER-01 竹蜻蜓：仅 `translateY + rotate + opacity` 平移淡出，桨叶用 `scaleX` 抖动，无搓动蓄力、无桨盘旋转、无爬升轨迹。
- F-TOP-01 陀螺：对轴对称图形做 2D `rotate(360deg)` 自转，视觉上几乎静止，无旋转纹理、无进动、无衰减。
- F-FORTUNE-01 东南西北：整体 `rotate + scale`，无折纸四瓣开合结构，无翻瓣揭示结果。

## 目标与量化指标

- G1 三个玩具均具备"准备 → 发生 → 衰减/揭示"三段物理时序，而非单一关键帧位移。
- G2 动画仅使用 `transform/opacity`（陀螺纹理流动使用 `background-position`，面积小、无布局抖动），不触发 reflow。
- G3 动画时长与结果展示计时严格一致，集中在 `src/modules/childhood.ts` 的 `toyPlayDurations`：竹蜻蜓 2400ms、陀螺 3000ms、东南西北 2200ms。
- G4 `prefers-reduced-motion` 下动画降级为短时过渡，交互与计时不变。
- G5 既有交互契约不变：tab 切换、计数、`data-testid`、localStorage 结构、结果文案随机逻辑均保持。

## 阶段计划

### M1 竹蜻蜓（F-COPTER-01）

- 结构：双手、桨盘（3D `rotateX(58deg)` 俯视椭圆）、桨叶、轮毂、竹杆、地面阴影、风线。
- 时序（0–2400ms）：0–550ms 双手快速对搓、桨盘启动旋转并出现残影；约 18% 处蓄力下沉；随后倾斜加速爬升，水平漂移并淡出；阴影同步缩小淡出；风线上飘。
- 验收：能明确看出"搓—转—飞"三段；桨盘为水平旋转椭圆盘而非左右抖动。

### M2 陀螺（F-TOP-01）

- 结构：鞭子弧、陀螺身（斜纹层 + 黄色环带 + 高光层）、木柄、尖端、地面阴影。
- 时序（0–3000ms）：0–500ms 鞭子甩入、陀螺受击压缩回弹；高速旋转阶段斜纹快速流动 + 小幅度进动摇摆（绕底部尖端 ±3–4deg）；后段纹理流动减速、进动幅度加大（±7–14deg）；最终向一侧倒下（62deg），阴影随偏移。
- 验收：轴对称陀螺的旋转通过表面纹理流动可感知；有"受击 → 稳定旋转 → 晃动衰减 → 倒下"完整过程。

### M3 东南西北（F-FORTUNE-01）

- 结构：四瓣折纸（每瓣横/纵两层嵌套，分别绕靠中心的竖边、横边做 3D 翻转），中央纸条。
- 时序（0–2200ms）：横向开合（0–20%）→ 纵向开合（20–42%）→ 横向开合（46–66%）→ 停顿 → 右上瓣掀起（76–92%）→ 纸条滑出（78–92%）。
- 验收：是"折纸开合 + 翻瓣揭示"，不再整体旋转缩放。

### M3.5 动效基座（插入在 M3 与 M4 之间，先于/伴随 M1—M3 落地）

- `modules/childhood.ts` 导出 `toyPlayDurations: Record<ToyId, number>`，作为 CSS 动画总时长与 `setTimeout` 的共同事实源。
- 玩具视觉拆分为 `src/components/toys/{CopterToy,TopToy,FortuneToy}.vue`，`ChildhoodView.vue` 仅传 `playing`，保持单文件可读性。
- 每组件内置 `prefers-reduced-motion` 降级；不新增依赖、不改存储结构。
- 结果展示期间由 `revealed` 属性保持动画终态：竹蜻蜓飞走、陀螺倒下、东南西北翻开并露出纸条，避免动画结束后瞬间复位出戏。
- 验收：单测断言时长表与 `toyIds` 对齐且为正整数；视图计时与 CSS 注释时长一致。

### M4 验证

- 单测：`tests/unit/childhood.spec.ts` 增加时长契约用例；运行 `npm test`。
- e2e：`tests/e2e/app.spec.ts` 童年用例改用 `toyPlayDurations` 驱动时钟，验证计数、禁用态、结果与刷新恢复。
- 构建：`npm run build` 通过。
- 回归：其余功能测试全量通过，确认无跨功能影响。

## ADR-01 玩具视觉组件化与时长集中

- 决策：三个玩具各自的 DOM 结构与 scoped 动画从 `ChildhoodView.vue` 拆出；动画时长常量放入逻辑模块。
- 理由：原文件动画样式混杂且时长魔法数（900ms）与动画脱节；拆分后每玩具独立演进，时长可被视图与测试共同引用。
- 影响：仅新增组件与常量，无路由、存储、接口变化；回滚即恢复旧视图与内联样式。

## 追溯矩阵

| 条款 | 实现 | 验证 |
| --- | --- | --- |
| F-COPTER-01 | `CopterToy.vue` 搓动/桨盘旋转/爬升 | M4 e2e copter 段 + 目检 |
| F-TOP-01 | `TopToy.vue` 受击/纹理流动/进动/倒下 | M4 e2e top 段 + 目检 |
| F-FORTUNE-01 | `FortuneToy.vue` 四瓣开合/翻瓣/纸条 | M4 e2e fortune 段 + 目检 |
| G3 时长一致 | `toyPlayDurations` | 单测时长契约 + e2e 时钟 |
| G4 减少动态 | 各组件 reduced-motion 媒体查询 | 代码审查 |
| G5 契约不变 | 视图仅换视觉层 | 全量单测/e2e |

## 风险与回滚

- 风险：3D `clip-path` 瓣片在个别浏览器渲染差异；陀螺纹理流动为 `background-position` 动画，低端机有轻微重绘成本。缓解：动画面积限制在舞台内，元素数量少。
- 回滚：恢复 `ChildhoodView.vue` 旧内联形状与 keyframes，删除三个组件与 `toyPlayDurations`，测试还原固定 950ms 时钟即可。