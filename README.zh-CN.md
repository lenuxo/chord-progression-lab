# 和弦进行实验室

**简体中文** · [English](README.md)

这是 Progression Lab 的改造版 Fork，使用 React 和 TypeScript 重构，原项目为 [analyticalchem/chord-progression-lab](https://github.com/analyticalchem/chord-progression-lab)。你可以在浏览器里编排和弦，用合成钢琴试听，再观察和弦功能、声部走向和五度圈。

[打开中文版站点](https://lenuxo.github.io/chord-progression-lab/#/?lang=zh) · [开始课程](https://lenuxo.github.io/chord-progression-lab/#/learn?lang=zh) · [体验原版](https://analyticalchem.github.io/chord-progression-lab/)

## Fork 的改动

- 用 React、TypeScript 和 Vite 重构。「和弦实验」与「课程」是独立页面，通过前端 hash 路由切换。
- 加入五节入门课和三节进阶课，涵盖 A/B 对比试听、和弦编辑和即时反馈。各单元分别保存进度。[课程 PRD](docs/interactive-harmony-course-prd.md) 记录了教学目标和练习流程。
- 加入简体中文界面。切换语言时保留当前和弦进行或课程步骤。
- 适配手机和平板，优化触控操作、小屏时间线及图表的横向浏览。

## 功能

- **互动课程**　入门从辨认和弦里的音开始，逐步做出两个自己的结尾。进阶学习属前和弦、属七和弦、拍号与休止。课程草稿和学习进度与「和弦实验」中的进行分开保存。`#/learn` 打开课程目录，`#/learn/endings` 直达结尾练习。
- **和弦编辑**　添加调内和弦、借用和弦或变化和弦，如 ♭VII、小调 iv、副属和弦和那不勒斯和弦。支持替换、排序、转位，以及七和弦、add9 和挂留音等变化。
- **时值与休止**　时间线按整小节换行。拖动右边缘可改变和弦时值并移动后续和弦，拖动左边缘可改变起拍、留下休止。和弦面板提供同样的时值和起拍控制。更换拍号时，时值按小节比例保留。
- **拍号与伴奏**　支持 2/4、3/4、4/4、5/4（3+2）、6/8、7/8（2+2+3）、9/8 和 12/8。可听持续和弦、逐拍弹奏、琶音或低音加和弦，并跟着拍点显示数拍。
- **和声分析**　钢琴键盘显示和弦音，张力曲线标出和弦功能，声部图和表格展示各音的移动，五度圈追踪根音走向。图上的和弦或音符可用于试听。
- **曲库与听力训练**　内置 14 条经典进行和 5 种终止式，可试听或载入编辑。练习题包括辨认进行、终止式和调内和弦。

## 无障碍与演示模式

界面以 WCAG 2.1 AA 为目标，支持键盘操作、可见的焦点状态、图表的文字说明以及深浅主题。点击「演示」、按 `Alt + Shift + P` 或打开 `#/?present=1` 可进入演示模式，按 `Esc` 退出。

## 本地运行与部署

使用 Node.js 20.19+ 或 22.12+。

```sh
npm ci
npm run dev
```

应用默认使用英文，可通过页顶切换语言，也可以使用 `#/?lang=zh` 或 `#/learn/endings?lang=zh` 直接打开中文界面。声音在浏览器里生成，和弦进行、偏好设置和课程进度都保存在当前浏览器。

```sh
npm run typecheck
npm run build
npm run preview
```

推送到 `main` 后，GitHub Actions 会构建并发布 `dist/` 到 GitHub Pages。其他静态站点也可直接部署该目录。hash 路由共用同一个 `index.html`，支持子目录部署和课程直达链接。

## 代码结构

| 文件 | 用途 |
| --- | --- |
| `index.html` | 应用入口 HTML |
| `src/routes.ts` | Hash 路由与语言切换 |
| `src/Page.tsx`、`src/SiteHeader.tsx` | 和弦实验页布局和主导航 |
| `src/course/` | 互动课程、作答反馈和进度保存 |
| `src/lab.ts` | 编辑状态、时值、本地保存和播放协调 |
| `src/theory.ts`、`src/data.ts` | 和声规则、配音、预设、终止式和拍号 |
| `src/audio.ts` | Web Audio 合成、伴奏和播放 |
| `src/Transport.tsx`、`src/Timeline.tsx`、`src/Inspector.tsx` | 播放设置与进行编辑 |
| `src/Charts.tsx`、`src/Analysis.tsx` | 键盘、图表与分析表格 |
| `src/Practice.tsx` | 预设试听与听力训练 |
| `src/i18n.tsx`、`src/ModelNotes.tsx` | 双语文案和模型说明 |
| `src/styles.css`、`src/views.css` | 页面布局、主题和演示样式 |
