# Pulse 仪表盘

一面常开的桌面信息墙：新闻、天气、待办、倒计时、每日一言、今日运势。采用 12 × 8 统一栅格，支持鼠标直接拖拽调整模块大小与位置，尺寸变化后模块自动切换排版（横条 / 竖条 / 方块 / 大区块）。

## 下载安装

到本仓库的 [Releases](../../releases/latest) 下载最新版，有两个包：

| 文件 | 说明 |
|---|---|
| `Pulse 仪表盘 Setup x.x.x.exe` | 安装版，可选安装目录，自动创建桌面与开始菜单快捷方式 |
| `Pulse 仪表盘 x.x.x.exe` | 便携版，双击即用，数据写在 exe 同级的 `data\` 目录，换机器拷走整个文件夹即可 |

应用未做代码签名，Windows 首次启动可能提示「未知发布者」，点 **更多信息 → 仍要运行** 即可。

## 功能

- **时钟**：大字时间 + 日期，小卡自动精简
- **天气**：Open-Meteo 实况 + 12 小时 + 7 天预报，按卡宽自动增减条数
- **新闻**：读取 `data/news.md`，卡越大显示条数越多、摘要越长
- **待办**：本地 `data/todos.json`，小卡自动隐藏表单与进度
- **今日运势**：本地日期哈希计算，无网络依赖
- **每日一言**：hitokoto 接口
- **倒计时**：本地计算，小卡只显示最近 1 项

**布局编辑**：按 `Ctrl+E` 或点顶栏「编辑布局」进入拖拽模式，按住卡片空白处移动，拖右下角青色手柄改大小；再按一次退出并保存。设置面板里可一键「恢复默认布局」。

## 从源码构建

需要 Node.js 18+：

```bash
npm install
npm run build          # 类型检查 + 前端构建
npx electron-builder --win   # 生成安装版 + 便携版到 dist-final/
```

开发模式：

```bash
npm run dev
npm run electron:dev   # 另开一个终端
```

## 数据目录

便携版把 `data\` 放在 exe 同级目录，安装版放在 `%APPDATA%\pulse-dashboard\`。仓库 `data\` 里只带模板文件：

- `news.md` — 新闻内容，可由外部 Agent 定时覆盖生成，格式见 `新闻格式说明.md`
- `新闻格式说明.md` — 写法规范

设置（城市、置顶、开机自启、刷新间隔、模块开关与布局）保存在 `%APPDATA%\pulse-dashboard\settings.json`。

## 二次开发

新增模块只需在 `src/modules/` 下建一个目录，放 `index.tsx` 默认导出 `DashboardModule` 契约，外壳与设置面板会自动发现并加上开关，无需改动其它文件。

完整约定见：

- [模块开发规格书.md](模块开发规格书.md) — 契约、IPC、样式系统、尺寸与排版规格、验收清单
- [使用说明.md](使用说明.md) — 日常使用与配置

模板在 `src/modules/_template/`（`.example` 后缀避免被自动扫描）。

## 技术栈

Electron 33 · React 18 · TypeScript 5 · Vite 6 · Tailwind CSS 3 · react-grid-layout 1.5
