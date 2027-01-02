# 期末自习室 · 协作规范（Contributing Guidelines）

欢迎参与 **Final Exam Hub（期末自习室）** 的题库建设、内容勘误与前端功能维护。为保证多人（及 AI 辅助）协作时数据一致、站点稳定部署且符合公开仓库合规要求，请在提交 Issue 或 Pull Request 前阅读本规范。

回归刷题页时，请检查揭晓前不显示解析、宽屏分栏与窄屏上下排版、答题卡跳题，以及两个模电科目共用的答题纸偏好。模电未设置时即使有草稿也应收起，其他科目沿用原有策略。

---

## 1. 项目架构与目录分工

本项目采用 **「总览大厅 + 统一刷题引擎 + 独立科目数据包」** 的纯前端模块化架构（Vite + Vanilla JS + KaTeX + PWA），合并到 `main` 分支后通过 GitHub Actions 自动部署至 GitHub Pages。

| 路径 | 职责 | 典型修改场景 |
| :--- | :--- | :--- |
| `public/data/subjects/<id>.json` | 各科题库、章节要点、例题、闪卡与模考规则 | 录题、勘误、补全章节与闪卡 |
| `public/assets/<subject>/` | 脱敏或自绘的题图资源（如电路图、示意图） | 为题库补充 `img` 图片资源 |
| `src/subjects/registry.js` | 科目注册表、主题配色、统计提示与本地存储键 | 新增科目、更新科目状态与题量提示 |
| `src/core/` | 判分引擎（`judge.js`）、富文本/公式渲染（`render.js`）、进度合并（`storage.js`）、PWA 安装（`pwaInstall.js`）与更新公告（`announcements.js`） | 扩展题型判分、公式/划线语法、同步逻辑或发布版本公告 |
| `src/views/` | 大厅视图（`lobby.js`）、刷题主控（`subjectApp.js`）、进度同步（`transferModal.js`）、PWA 安装引导（`pwaInstallUI.js`）与公告弹窗（`announcementsUI.js`） | UI 交互优化与功能迭代 |
| `src/styles/` | 全站样式、主题变量、计算器、答题纸及 PWA/公告弹窗样式 | 视觉与移动端/打印排版适配 |
| `public/sw.js` | PWA 离线缓存 Service Worker（含全套 PNG 图标与版本更新广播） | 离线缓存策略更新 |
| `scripts/` | 数据校验与本地离线提取辅助脚本 | 题库校验与批量转换工具 |

---

## 2. 分支策略与提交流程

### 2.1 分支规范

- **`main` 为线上发布分支**：任何推送到 `main` 的提交都会触发 `.github/workflows/deploy.yml` 自动部署 GitHub Pages。日常协作请从 `main` 切出新分支开发，**通过 Pull Request 合并**，不直接向 `main` 推送未经校验的改动。
- **分支命名**：采用 `<type>/<scope>-<short-desc>`（小写字母与连字符）：
  - `data/english-unit1-5`：录题、补全题库或勘误
  - `feat/exam-review-filter`：新增前端功能
  - `fix/fill-answer-aliases`：修复代码或渲染 Bug
  - `docs/contributing-guide`：文档与协作规范更新
  - `chore/ci-validate-schema`：构建、CI、脚本等工程维护

### 2.2 Commit 提交规范

延续仓库现有的 **Conventional Commits** 风格：

```text
<type>(<scope>): <简明中文或英文说明>
```

常用 `<type>`：
- `data`：题库录入、答案勘误、闪卡或章节要点更新（如 `data(probability): add 2024 final exam questions`）
- `feat`：新增前端功能或新增科目模块
- `fix`：修复功能缺陷、判分逻辑、排版或链接错误
- `docs`：文档、README、协作规范更新
- `refactor`：不改变外部行为的代码重构
- `chore`：依赖、构建配置、CI 工作流或辅助脚本调整

### 2.3 Pull Request 协作约定

1. **小步拆分、单 PR 单主题**：请勿将「修改刷题引擎代码」与「批量录入几百道题」混在同一个 PR 中。
2. **避免多人同时改同一科目 JSON**：准备大批量录入某科目题库前，建议先在 Issues 中认领或说明负责的章节范围，减少 JSON 合并冲突。
3. **JSON 格式约定**：
   - `english-translation.json`、`probability.json`、`analog-electronics.json` 及新增科目统一采用 **UTF-8、2 空格缩进** 的可读格式，便于 PR 逐行 Review 答案。
   - `maogai.json` 体积较大（355 题），如仅勘误少量题目可直接修改并确保 JSON 合法。
4. **合入前必须通过检查**：本地与 GitHub Actions CI 均需通过 `npm run validate`、`npm test` 和 `npm run build`。

### 2.4 按体量发版与可操作更新公告规范（避免频繁打扰用户）

> **这是本仓库的必要协作规范**，版本号同步校验已接入 `npm run validate` 与 GitHub Actions CI：

1. **达到一定改变量才发新版与公告（禁止频繁弹窗打扰）**：
   - 日常零星 Bug 修复、文案/样式微调、少量错题勘误、后端代理/构建脚本热修复或文档规则修改，**不要**升级 `package.json` 版本号，也**不要**新增公告，避免频繁弹窗影响同学刷题体验。
   - 仅当累积的用户可见改动达到明显体量时，才统一升版并发布一条汇总公告，例如满足以下任一条件：
     - 上线重要新功能或客户端大升级；
     - 新增科目，或题库/闪卡大幅扩充（如单次或累积新增 **≥ 20 道题/闪卡** 或整套真题/完整章节）；
     - 累积了 **≥ 3–5 项** 值得告知同学的体验优化或重要修复；
     - 仓库维护者明确要求发版/发公告。
2. **发版时必须写入可操作公告（`src/core/announcements.js`）并同步版本号**：
   - 满足发版门槛时（可先运行 `npm run release:check` 自动评估），在 `src/core/announcements.js` 的 `RELEASE_ANNOUNCEMENTS` 数组**最顶部（索引 0）**新增一条公告，包含唯一 `id`、语义化 `version`（`vX.Y.Z`）、发布日期 `date`（`YYYY-MM-DD`）、`title`、`summary`、`highlights`（要点列表），以及**至少 1 个用户可直接点击执行的操作按钮 `actions`**（确保同学「知道更新了什么」且「点一下就能直接用」）。
   - 同时更新 `package.json` 与 `src-tauri/tauri.conf.json` 的 `version` 字段，使 `v${package.json.version}` 与 `RELEASE_ANNOUNCEMENTS[0].version` 严格一致（`npm run validate` 会强制校验）。未达发版门槛的小改动保持版本号与公告不变即可。
3. **仓库信息必须及时更新**：
   - 新增/修改功能、增删科目/题量、升级缓存策略或调整部署地址时，必须同步更新 `README.md`、`CONTRIBUTING.md`、`.github/PULL_REQUEST_TEMPLATE.md` 等仓库文档，确保项目简介、功能清单、题量统计与线上实际状态保持一致。

---

## 3. 题库数据与科目模块规范

### 3.1 新增科目步骤

1. 在 `public/data/subjects/<id>.json` 按统一 Schema 创建科目数据包（`<id>` 仅使用小写字母、数字和连字符，如 `linear-algebra`）。
2. 在 `src/subjects/registry.js` 的 `SUBJECTS` 数组中追加一条科目元信息（含主题配色 `theme`、`storageKey` 与 `statsHint`）。
3. 运行 `npm run validate` 和 `npm run build`，并在本地打开浏览器验证大厅卡片、9 大页签、刷题判分与模考流程。

### 3.2 不可触碰的数据红线

> 以下约定直接关联线上用户的 `localStorage` 进度、错题本与统计逻辑，请务必严格遵守：

1. **严禁随意修改已上线科目的 `storageKey`**：修改会导致老用户本地刷题进度、错题本和模考历史全部丢失。新科目统一命名为 `feh-subject-<id>-v1`（保留旧版毛概兼容键 `maogai-2023-final-v1` 不变）。
2. **严禁修改已上线题目的 `id`**：勘误时只改题干/选项/答案/解析，不改原有 `id`；新增题目顺延编号。
3. **闪卡 `id` 与题目 `id` 命名隔离**：
   - `src/core/storage.js` 通过正则 `/^(fc|c)\d+$/` 识别闪卡以排除在大厅刷题进度统计之外。
   - **所有闪卡 `id` 必须匹配 `/^(fc|c)\d+$/`**（推荐 `fc1`、`fc2`…）。
   - **所有题目 `id` 严禁匹配 `/^(fc|c)\d+$/`**（推荐 `<科目前缀>-<题型缩写><序号>`，如 `eng-s1`、`prob-f2`、`ae-c1`、`c0-s1`）。
4. **保持 `registry.js` 的 `statsHint` 同步**：增删题目、章节或闪卡后，必须同步更新 `src/subjects/registry.js` 中该科的 `statsHint: { questions, chapters, cards }`（CI 会自动检查）。

### 3.3 科目 JSON 结构规范

每个 `public/data/subjects/<id>.json` 顶层包含 7 个字段：

```json
{
  "id": "subject-id",
  "version": 1,
  "meta": { ... },
  "chapters": [ ... ],
  "questions": [ ... ],
  "examples": [ ... ],
  "cards": [ ... ]
}
```

#### ① `chapters`（章节数组）
- `ch`（必填，整数，从 `0` 开始连续递增）：章节索引，供题目 `ch` 引用。
- `code`（必填）：章节短号，如 `"第1章"`、`"Unit 1"`。
- `title`（必填）：章节标题。
- `summary`（必填）：章节核心概述。
- `focus` / `difficult`（字符串数组）：核心考点 / 重难点辨析。
- `logic`（字符串）：章节知识主线。

#### ② `questions`（题库数组）
| 字段 | 必填 | 说明 |
| :--- | :--- | :--- |
| `id` | 是 | 科内唯一 ID，不能匹配 `/^(fc\|c)\d+$/` |
| `ch` | 是 | 对应 `chapters` 中的 `ch` 索引 |
| `chCode` | 是 | 章节短号（与对应章节 `code` 一致） |
| `t` | 是 | 归类题型名称，必须在 `meta.types` 中声明 |
| `origType` | 推荐 | 原始来源题型名（如 `"辨析题"`、`"考研真题"`） |
| `n` | 推荐 | 本章/本题型序号（正整数） |
| `q` | 是 | 题干文本（支持富文本语法） |
| `o` | 是 | 选项数组；单选/多选填选项文本数组，判断/填空/主观题填 `[]` |
| `a` | 是 | 标准答案数组（见下方题型规则）；主观题填 `[]` |
| `ans` | 是 | 详细解析或参考答案 |
| `key` | 推荐 | 一句话核心考点/速记口诀 |
| `mode` | 可选 | 显式指定判分模式：`single` / `multi` / `judge` / `fill` / `subjective`（省略时由 `judge.js` 自动推断） |
| `aliases` | 可选 | 填空题等价答案映射，如 `{ "18.4": ["92/5"] }` |
| `any` | 可选 | 填空题设为 `true` 时表示多空答案不区分先后顺序 |
| `caseSensitive` | 可选 | 填空题是否区分大小写（默认 `false`） |
| `mat` | 可选 | 材料分析题、英译汉/汉译英的原文材料 |
| `img` | 可选 | 题图路径数组，如 `["./assets/analog-electronics/q1.png"]` |
| `walk` | 可选 | 分步拆解：`{ "title": "...", "lines": [["步骤标题", "说明"]] }` |
| `ex` | 可选 | 重点例题/高频母题标签说明（非空时归入 `example` 筛选） |
| `ky` / `kyTag` | 可选 | 是否为真题（布尔值）及年份标签 |
| `pg` / `jNote` / `warn` | 可选 | 页码、补充说明与易错警示 |

#### ③ 五类题型的 `o` / `a` 填写约定（对齐 `src/core/judge.js`）
- **单选题（`single`）**：`o` 至少 2 项；`a` 为单元素大写字母数组，如 `["B"]`（且索引不得超出 `o` 长度）。
- **多选题（`multi`）**：`o` 至少 2 项；`a` 为多个大写字母数组，如 `["A", "C", "D"]`。
- **判断题（`judge`）**：`o` 为 `[]`；`a` 只能是 `["对"]` 或 `["错"]`。
- **填空题（`fill`）**：`o` 为 `[]`；`a` 为每空标准答案数组（同一空多个直接等价项可用 `" / "` 分隔，或额外配置 `aliases`）。
- **主观题（`subjective`）**：如论述、简答、计算、证明、翻译题，`o` 为 `[]`，`a` 为 `[]`，标准答案写在 `ans` 中。

#### ④ `examples`（重点例题）与 `cards`（速记闪卡）
- `examples`：`id`、`kind`、`score`、`source`、`title`、`subQ`、`fullAns`、`tips` 等；若填写了 `linkId`，必须指向 `questions` 中已存在的题目 `id`。
- `cards`：`id`（必须匹配 `/^(fc|c)\d+$/`）、`cat`（建议属于 `meta.cardCategories`）、`ask`、`back`、`tip`。

### 3.4 富文本、公式、划线词与题图语法（对齐 `src/core/render.js`）

- **行内公式**：使用 `$ ... $`（紧贴内容，不要在 `$` 内侧留空格），JSON 字符串内反斜杠必须双写，例如 `"$P(A\\mid B)=\\frac{P(AB)}{P(B)}$"`。
- **行间公式**：使用 `$$ ... $$`。
- **划线词 / 重点短语**：使用 `==短语==`，渲染为带高亮下划线的 `<u class="ulTerm">`（适用于翻译语境选词题）。
- **题图嵌入**：在 `img` 数组中声明图片相对路径（以 `./assets/<subject>/...` 开头），可在 `q` 或 `ans` 中写 `【图1】`、`【图2】` 实现行内插入；未写标记的图片会自动渲染在题干下方图库，且全站自动支持点击放大（Lightbox）。
- **安全转义**：题目、选项、解析和闪卡文本均自动 HTML 转义，**不要在其中手写 HTML 标签**（仅 `meta.examNotice` 和 `meta.examStrategyHtml` 支持受控的 `<b>` / `<br>` 标签）。

---

## 4. 资料合规、版权与隐私安全红线

本仓库为 **GitHub Public（公开）仓库**，所有协作者必须严守以下底线：

1. **严禁提交受版权保护的原始文件**：
   - 不得提交原始课本 PDF、完整电子书、教师 PPT/PPTX 课件原件、DOC/DOCX 文档、整套试卷原件压缩包或课程录屏（`.gitignore` 已忽略 `raw-materials/` 及常见文档后缀，**严禁使用 `git add -f` 强行提交**）。
   - 仅允许提交经过结构化提炼的知识点、原创题解、公式卡片与脱敏整理后的练习题。
2. **题图资源规范**：
   - 优先使用自绘 SVG/PNG 电路图与示意图，存放在 `public/assets/<subject>/`。
   - 图片需去除水印、姓名、班级、学号、教师个人信息，建议单张控制在 **300 KB 以内**。
3. **严禁硬编码个人路径与敏感信息**：
   - `scripts/` 中的任何脚本不得硬编码个人电脑绝对路径（如 `C:\Users\...`、微信缓存路径 `wxid_...`）、邮箱、密钥、Token 或 Cookie，输入文件路径请一律通过命令行参数或环境变量传入。

---

## 5. 前端代码与 PWA 规范

- **保持轻量与零额外框架依赖**：延续原生 ES Modules + Vite 架构，避免为简单交互引入重型 UI 框架。
- **路径兼容性**：所有静态资源与数据请求必须使用相对路径（`./...`），确保在 GitHub Pages 子路径（`/final-exam-hub/`）下正常运行。
- **主题隔离**：所有颜色通过 `src/subjects/registry.js` 的 `theme` 和 CSS 变量控制，不要在通用组件里写死单科配色。
- **原生客户端与图标管理**：
  - 桌面客户端基于 Tauri v2，安卓基于 Capacitor。发布前按下方说明配置签名，官网从 GitHub Releases 获取安装包。

### 原生客户端签名与更新

1. 在可信维护机上执行 `npx -y @tauri-apps/cli@2 signer generate -w ~/.tauri/feh.key`，已有密钥请复用。将公钥文件内容写入 GitHub Actions 变量 `TAURI_UPDATER_PUBLIC_KEY`，私钥内容和密码分别写入 Secrets `TAURI_SIGNING_PRIVATE_KEY`、`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`。离线备份密钥，切勿提交。更新签名不等同于 Windows 代码签名或 Apple 公证。
2. 复用上一版 APK 的 keystore，设置 Secrets `ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASS`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASS`。用 `apksigner verify --print-certs` 比较新旧证书。若旧临时密钥已丢失，先通知用户备份，新的固定签名无法覆盖旧包。
3. 同步 package、Tauri、Cargo、公告版本，使用递增的稳定版 x.y.z（次版本、修订各不超过 999）。推送对应 vX.Y.Z 标签，或从 main 或 release/native-X.Y.Z 手动运行 release-apps 仅暂存 signed-candidate 验证包，手动运行不直接发布。PR 仅编译，发布要求三端成功，不覆盖已有 Release。脚本生成 latest.json 和 android.json，缺少签名将阻止发版。
4. 首次手动安装签名版。下一版用测试设备检查稍后再说、设置手动检查、离线启动、升级后保留记录与异常签名拒绝。macOS 先将应用拖入 Applications，Android 按系统提示授权并再次检查更新。
5. 手动构建结束后，在同一分支再次运行 release-apps，将上次的 Actions run ID 填到 candidate_run。只在临时执行器内生成 4.8.0 测试基线，更新源指向本机回环地址，候选包保持原样。验证三端收到清单并下载，Windows 和 macOS 检查安装版本，Android 还检查 UID 与 versionCode。测试基线不得上传。标签发布也必须通过这三项验证。
  - `public/manifest.webmanifest` 必须保持 `icon-192.png`、`icon-512.png`、`icon-maskable-512.png` 与 `apple-touch-icon.png` 完整（修改 `public/icon.svg` 后请运行 `python scripts/generate_pwa_icons.py` 同步重新生成 PWA 与 Tauri 图标）。`public/sw.js` 当前使用 `CACHE_NAME = 'final-exam-hub-v8'`，若修改了核心入口资源或发生破坏性缓存结构变更，请同步递增版本号（如 `v9`）。

---

## 6. 本地验证与发布流程

### 6.1 提交 PR 前的本地必检命令

```bash
# 1. 安装依赖（首次或依赖变更时）
npm install

# 2. 校验全部科目 JSON Schema、ID 唯一性、答案合法性与 registry 同步
npm run validate

# 3. 验证生产构建无报错
npm run build

# 4. 本地预览并人工抽查改动页面（含公式、划线词、题图、判分与移动端排版）
npm run preview
```

### 6.2 AI 辅助录题与开发约定

鼓励使用 AI 辅助整理知识点、排版 LaTeX 公式与编写代码，但在发起 PR 前，提交者本人必须完成以下人工核验：
- 抽查新录入题目的题干、选项与答案是否与真实考点一致，防止 AI 幻觉产生错题；
- 在浏览器中实测 KaTeX 公式是否无红色报错、题图能否正常加载放大；
- 确认运行 `npm run validate` 和 `npm run build` 全部通过，且未带入隐私路径或原始版权文件。

### 6.3 线上部署

- PR 通过校验并合并至 `main` 分支后，GitHub Actions（`.github/workflows/deploy.yml`）会自动执行 `npm ci && npm run build` 并部署到 GitHub Pages（过渡保留旧站）；新主域名由 Cloudflare Workers 静态资源托管（`wrangler.jsonc`）：
  - 全新主域名（Cloudflare）：https://20268686.xyz/
  - 旧地址（GitHub Pages 保留过渡）：https://wengqidaifeng-code.github.io/final-exam-hub/
