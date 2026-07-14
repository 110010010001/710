# RuyiHermesAgent

基于 [Nous Research Hermes Agent](https://github.com/NousResearch/hermes-agent) 的**便携式本地副本**：运行时数据落在仓库内 `workspace/`，通过 `run.ps1` / `run.sh` 注入 `HERMES_HOME`，复制整棵目录即可复现环境。

| 项 | 说明 |
|----|------|
| 远程仓库 | `git@github.com:110010010001/710.git` |
| Python | 建议 3.11–3.13（本机可用 `.venv`） |
| Node | `^20.19` 或 `>=22.12`（桌面端） |
| `HERMES_HOME` | `<仓库根>/workspace` |

---

## 项目结构

```text
RuyiHermesAgent/
├── run.ps1 / run.sh          # 便携启动：注入 HERMES_HOME=workspace
├── start-hermes.cmd          # 打包版桌面端启动（需先 pack）
├── hermes / run_agent.py     # CLI 入口
├── workspace/                # 运行时家目录（配置、会话、日志）
│   ├── .env                  # API Key（勿提交）
│   ├── .env.example
│   └── config.yaml           # 模型 / 供应商 / 平台
├── agent/ / tools/ / skills/ # Agent 核心、工具、技能包
├── gateway/                  # 多平台消息网关
├── tui_gateway/              # JSON-RPC / WebSocket（Dashboard / Desktop 后端）
├── hermes_cli/               # CLI、Dashboard、Web 资产
├── apps/
│   ├── desktop/              # Electron 桌面壳（React + Vite）
│   ├── shared/               # 桌面与 Web 共用客户端
│   └── bootstrap-installer/  # 安装引导相关
├── web/ / ui-tui/ / website/ # Web UI、TUI、文档站
├── plugins/ / providers/     # 插件与模型供应商适配
├── docker/ / scripts/ / docs/
└── package.json              # npm workspaces（desktop / web / ui-tui）
```

### 结构关系（示意）

```mermaid
flowchart TB
  subgraph user [使用入口]
    CLI["run.ps1 / hermes CLI"]
    Dash["Dashboard 浏览器"]
    Desk["Desktop Electron"]
  end

  subgraph home [HERMES_HOME = workspace]
    ENV[".env"]
    CFG["config.yaml"]
    LOG["logs / sessions"]
  end

  subgraph core [核心运行时]
    Agent["agent / run_agent"]
    Tools["tools / skills"]
    GW["gateway"]
    TUI["tui_gateway<br/>hermes serve"]
  end

  subgraph ui [前端]
    Web["web"]
    Shared["apps/shared"]
    Electron["apps/desktop"]
  end

  CLI --> Agent
  Dash --> TUI
  Desk --> TUI
  Electron --> Shared
  Web --> Shared
  Agent --> ENV
  Agent --> CFG
  Agent --> Tools
  TUI --> Agent
  GW --> Agent
  Agent --> LOG
```

---

## 快速开始（Windows）

```powershell
cd <本仓库根目录>

# 1. Python 虚拟环境（若尚无）
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .

# 2. 配置密钥
# 复制 workspace\.env.example → workspace\.env，填入 OPENAI_API_KEY 等
# 按需编辑 workspace\config.yaml（模型、custom_providers）

# 3. 启动
.\run.ps1 doctor    # 自检
.\run.ps1           # 交互对话
.\run.ps1 chat -q "你好"
.\run.ps1 dashboard # 网页 Dashboard（本地端口见提示）
```

**不要**双击用记事本打开 `run.ps1`；请在 PowerShell 中执行 `.\run.ps1`。

### Linux / macOS

```bash
chmod +x run.sh
./run.sh doctor
./run.sh
```

---

## 配置说明

### `workspace/.env`

常见项（密钥勿提交）：

- `OPENAI_API_KEY` — API 密钥  
- `OPENAI_BASE_URL` — 兼容端点（如硅基流动 `https://api.siliconflow.cn/v1`）

### `workspace/config.yaml`

- `custom_providers`：非官方 OpenAI 主机需显式配置，并通过 `key_env` 引用 `.env` 中的变量  
- `model.provider` / `model.default`：默认供应商与模型  
- `platforms.*`：网关、api_server 等开关  

硅基流动等自定义端点示例思路：`provider: custom:siliconflow` + `key_env: OPENAI_API_KEY`。

---

## 桌面端（Electron）

### 开发依赖

在**仓库根**安装（不要只在 `apps/desktop` 单独 `npm install`）：

```powershell
npm ci
# 或：npm install
```

### 脚本与产物

| 命令 | 作用 | 产物位置 |
|------|------|----------|
| `npm run dev -w apps/desktop` | Vite + Electron 开发 | 默认端口 5174（若 EACCES 可改端口） |
| `npm run build -w apps/desktop` | 构建前端 + 主进程 | `apps/desktop/dist/` |
| `npm run pack -w apps/desktop` | 未打包目录 | `apps/desktop/release/win-unpacked/` |
| `npm run dist:win -w apps/desktop` | Windows 安装包 | `apps/desktop/release/` |

构建戳需要 git ref；无仓库时可临时设置：

```powershell
$env:GITHUB_SHA = "0000000000000000000000000000000000000000"
$env:HERMES_HOME = "<仓库根>\workspace"
npm run pack -w apps/desktop
```

### 启动打包版

推荐使用仓库根的 `start-hermes.cmd`（已设置 `HERMES_HOME` 与 `HERMES_DESKTOP_HERMES_ROOT`），或：

```powershell
$env:HERMES_HOME = "<仓库根>\workspace"
$env:HERMES_DESKTOP_HERMES_ROOT = "<仓库根>"
Start-Process "<仓库根>\apps\desktop\release\win-unpacked\Hermes.exe"
```

直接双击 `Hermes.exe`、未设置上述变量，可能导致后端解析失败或 IPC 报 `Error invoking ...`。

启动日志：`workspace/logs/desktop.log`。桌面端使用无头 `hermes serve`（`tui_gateway`），不依赖浏览器 Dashboard UI。

---

## npm Workspaces

根 `package.json` 声明：

- `apps/*`（含 `desktop`、`shared`、`bootstrap-installer`）  
- `ui-tui`、`web`  

桌面构建依赖根目录 `node_modules`（见 `apps/desktop/scripts/assert-root-install.mjs`）。

---

## 常用命令速查

```powershell
.\run.ps1 doctor
.\run.ps1 chat -q "ping"
.\run.ps1 gateway start
.\run.ps1 dashboard

npm ci
npm run pack -w apps/desktop
.\start-hermes.cmd
```

---

## 安全与忽略规则

- **勿提交**：`workspace/.env`、密钥、会话库、`node_modules/`、`apps/desktop/release/`  
- 项目 `.gitignore` 已排除密钥、会话、缓存与桌面 `dist`/`release`  
- 本仓库约定：**清理与写操作仅限本仓库工作区**，勿对盘符根目录做批量删除

---

## 许可与上游

- 上游：Nous Research **Hermes Agent**（详见官方 [README](https://hermes-agent.nousresearch.com/) 与仓库 `LICENSE`）  
- 本目录为课程/本地便携部署副本（RuyiHermesAgent），以本文件为准说明本地用法；多语言官方说明见 `README.zh-CN.md` 等

---

## 故障排查

| 现象 | 排查 |
|------|------|
| 401 / No API key | 检查 `workspace/.env`、`config.yaml` 的 `key_env` / `custom_providers` |
| Dashboard 提示 api_server 断开 | 未配 `API_SERVER_KEY` 时可关闭 `platforms.api_server`；网页对话走内置网关 |
| 桌面 `Error invoking` | 用 `start-hermes.cmd`；查 `workspace/logs/desktop.log` |
| `npm run pack` 要 git SHA | 设置 `$env:GITHUB_SHA` 或先 `git commit` |
| 5174 `EACCES` | 换端口启动 Vite，并设置 `HERMES_DESKTOP_DEV_SERVER` |
