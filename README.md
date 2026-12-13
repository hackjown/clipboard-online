# Clipboard Online · 多端剪贴板（Monorepo）

跨设备在线剪贴板：**私有区 + 公共区**，Web 服务端 + Flutter 桌面/移动客户端。

```
clipboard_online/
  server/     FastAPI 后端（纸与墨 Web UI + API + WebSocket）
  client/     Flutter 客户端（macOS + iOS + Android）
  .github/    Docker / Flutter CI
```

## 服务端（Docker / 本地）

```bash
cd server
./run.sh                          # http://0.0.0.0:8099
# 或
docker build -t clipboard-online .
docker run -d -p 8099:8099 -e CLIP_PASSWORD=  -v clip-data:/data clipboard-online
```

- API / Swagger：`/docs` · `/openapi.json`
- 客户端对接文档：[`server/docs/CLIENT_API.md`](server/docs/CLIENT_API.md)
- 原生路线图：[`server/docs/CLIENT_ROADMAP.md`](server/docs/CLIENT_ROADMAP.md)

CI：推送 `main` / tag 时构建并推送到 `ghcr.io/<owner>/<repo>/clipboard-online`。

## 客户端（Flutter · Mac / iOS）

详见 [`client/README.md`](client/README.md)。

```bash
cd client
flutter pub get
flutter run -d macos
# 真机构建见 client/README（需在 Mac + Xcode 上签名）
```

- 认证：Bearer token（`flutter_secure_storage`）
- 功能：公共/私有列表、添加文本、上传文件/相册图、分享二维码、过期与敏感提醒、收藏/置顶、WebSocket 同步
- **Mac**：可选「监听剪贴板」轮询，变化时确认后上传为私有
- **iOS**：**不做**后台剪贴板监听；前台「从剪贴板导入」；Deep link `clipboard://s/<token>`
- **快传**：Mac 拖放 / 手机选文件 → 私有上传，对端 WebSocket 同步；系统分享 + 访达显示
- **通知**：App 运行/刚退后台时，其他设备发来新私有内容会本地通知 + 角标（无 APNs 后台推送，见 client/README）
- **Android**：完整客户端；`flutter build apk --release` 见 client/README
- **iOS 分享入**：Share Extension 源码在 `client/ios/Share Extension/`，签名步骤见 `client/ios/SHARE_EXTENSION.md`


## 下载（GitHub Releases）

推送 `v*` 标签（如 `v0.1.0`）后，CI 自动发布 Release，包含：

| 文件 | 说明 |
| --- | --- |
| `clipboard-android.apk` | Android 安装包（debug 签名，可直接侧载） |
| `clipboard-macos.zip` | macOS `.app`，**未签名、未公证**：右键 →「打开」，或 `xattr -cr clipboard_client.app` |
| `clipboard-ios-unsigned.ipa` | iOS **未签名** IPA，**不能直接安装**；用 AltStore / Sideloadly / TrollStore 或自有证书重签（见下） |

> **macOS 说明**：CI 产出的 macOS 应用未签名，没有 Keychain 权限（-34018），因此登录令牌回退保存到本地应用偏好设置（SharedPreferences）；iOS/Android 仍使用 Keychain/Keystore。

### iOS IPA 说明

- 该 IPA 由 `flutter build ios --no-codesign` 打包（`Payload/Runner.app`），**未签名**，须重签后才能安装：
  - **AltStore / SideStore / Sideloadly**：用你的 Apple ID 自动重签（免费账号 7 天过期）；
  - **TrollStore**（仅特定 iOS 版本）：可直接安装未签名 IPA；
  - 或用自己的开发者证书在 Xcode / `fastlane` / `zsign` 中重签。
- Bundle ID：`com.clipboard.online.clipboardClient`，侧载工具可能会改写它；App Group 为 `group.com.clipboard.online.clipboardClient`。
- IPA **已嵌入 Share Extension**（`Payload/Runner.app/PlugIns/ShareExtension.appex`，Bundle ID `com.clipboard.online.clipboardClient.ShareExtension`，CI 会校验）。重签后微信/相册/文件的分享面板里才会出现「剪贴板」；签名与 App Group 说明见 [`client/ios/SHARE_EXTENSION.md`](client/ios/SHARE_EXTENSION.md)。
- 免费 Apple ID 无法使用 App Groups；重签时若报 entitlement 错误，可去掉 App Group（主 App 的快传不依赖它，仅 Share Extension 需要）。

服务端 Docker 镜像：`ghcr.io/hackjown/clipboard-online/clipboard-online`（`v*` 标签同时推 `latest` 与版本号）。
私有仓库的镜像默认私有，拉取前先 `docker login ghcr.io`（用有 `read:packages` 的 PAT）。

## 推送到 GitHub

本仓库已在本地 `git init` 并完成初始提交。在你本机或 1:1 会话里登录 `gh` 后：

```bash
gh repo create clipboard_online --private --source=. --remote=origin --push
# 或先建空仓再：
git remote add origin git@github.com:<you>/clipboard_online.git
git push -u origin main
```

请勿提交 `.venv`、`data/*.json`、真实密钥。


## 本版新增（客户端 v0.1.26）

- 条目卡片的「预览 / 备注·改名 / 打开方式」排成一行。
- iOS 回到 App 时先看剪贴板有没有变过（只读 changeCount，不触发「允许粘贴」）；没变就不读，不再每次打开都弹窗。

## 客户端 v0.1.25

- 手机端文件条目新增「打开方式」：iOS 弹系统「用其他应用打开」菜单，dwg 等文档可直接交给 CAD 看图 App；Android 走系统选择器。
- Android 收到的 APK 显示「安装」，直接调起系统安装器（首次需在设置里允许「剪贴板」安装未知应用）。
- Android 保险库「拍照识别」（银行卡 / 身份证 / 笔记）改用离线 ML Kit 中文识别，与 iOS 一致。

## v0.1.24

- 管理员登录后，网页顶栏直接显示「后台管理」入口（手机端在账号菜单里）；普通账号看不到。
- 修复升级后浏览器沿用旧的 CSS/JS 缓存，导致后台样式错乱、入口不出现：页面里的静态资源现在带版本号，`/static` 也要求每次校验。

## v0.1.23

- **后台管理 `/admin`（用户与数据管理）**：沿用剪贴板的纸与墨风格，桌面、手机、深色模式都适配。
  - 管理员：第一个注册的账号自动成为管理员（老数据升级时由最早注册的账号担任）；也可用环境变量 `CLIP_ADMIN=用户名1,用户名2` 固定指定；后台里可再增减，系统始终保留至少一位可用的管理员。管理员在账号菜单里会看到「后台管理」。
  - 概览：用户数、条目、占用空间、回收站、分享链接、密码库、在线连接、磁盘用量，以及占用最多的用户。
  - 用户：搜索 / 筛选（管理员、已停用、在线），新建用户、重置密码、改用户名、设为或取消管理员、强制下线、停用 / 启用、删除账号（连同全部条目、文件和密码库）。停用、强制下线和改密码会让该账号已有的登录立即失效。
  - 数据：按用户、类型、公共 / 私有、状态（有效 / 已分享 / 回收站）筛选和搜索所有用户的内容，查看全文或预览图片 / 视频，下载文件，撤销分享，单条或批量彻底删除。
  - 设置：后台开关注册（优先于 `CLIP_REGISTER`），清空所有回收站、清理过期内容、清理孤儿文件、撤销全部分享链接。
- **修改登录密码**：账号菜单新增「修改登录密码」，改完后其他设备需重新登录（`POST /api/account/password`）。

## v0.1.22

- **彻底修复删除文件移入回收站提示条不消失问题**：重构为轻量安全的在屏浮动撤销条，带超时自动隐藏（4秒）、撤销及一键手动关闭按钮，切换页面、切换标签或进入保险箱自动清理，彻底杜绝全局 SnackBar 残留悬挂。
- **iOS 密码保险箱新建条目分类选择器优化**：去除勾选图标（✓），文字横向单行展示不再换行/竖排，选中底色调整为与「加密保存」一致的品牌主题强调色（Accent）。
- **优化 Mac 端偶发网络/DNS 抖动提示**：后台静默轮询成功时自动清理历史错误；已有数据时遇到短暂 DNS 抖动不打扰用户，异常提示条增加可点击关闭按钮与友好文案。

## v0.1.21

- **密码保险箱拍照识别与文字扫描（VisionKit 离线原生）**：卡片、证件支持一键拍照或从相册选择自动提取卡号、有效期、持卡人、身份证号、姓名、地址等信息；安全笔记支持拍照扫描直接提取文字填入，100% 本机离线运行，保护隐私。
- **修复删除文件后提示条残留问题**：优化 SnackBar 提示时长为 2 秒并支持轻扫消除，进入保险箱及切换页面时自动彻底清除残留提示。
- **密码导入兼容性增强**：完美兼容 iOS 自带「密码」App 导出的 `passwords.csv`（含 2FA 验证码、备注等）。

## v0.1.20

- **iOS / 移动端端到端加密密码保险箱 Face ID 人脸识别解锁**：支持使用 iOS Face ID / 触控 ID / 生物识别快速解锁密码保险箱，主密码加密存储于本地系统安全钥匙串（Keychain / Secure Enclave），实现免输入密码一键解密进入；提供自动人脸识别、快捷刷脸按钮及主密码备用解锁；保险箱内支持随时一键开启或关闭 Face ID 解锁。
- **条目卡片操作按钮布局精准优化**：底部操作栏恢复原有上下两排布局，删除按钮紧邻「置顶」图标放置，整行 5 个功能图标紧凑排布不折行，不再单独占用第三行；卡片头部布局恢复整洁。

## v0.1.19

- **端到端加密密码保险箱多端分类表单定制**：登录、安全笔记、银行卡片、证件资料（新增）、API 密钥各大类别提供独立定制表单与字段输入；详情查看与条目列表副标题自适应分类展示（Web / iOS / Android / macOS / 浏览器扩展全端同步）。
- **iOS 移动端交互体验优化**：条目卡片删除按钮移至右上排不换行，操作栏保持单行显示；有效期选择器（含分享扩展设置）紧凑优化，保证「永不过期」始终同排显示。
- **分享安全设置精简**：移除分享界面的「限 5 次」选项。

## v0.1.18

- **Chrome / Edge 密码保险箱扩展（Manifest V3）**：新增 `extension/`（Release 附 `clipboard-vault-extension.zip`），支持自动填充账号密码与 2FA（Shadow DOM 悬浮 🔑 菜单，兼容 React/Vue/Angular）、提交新登录自动提示一键保存、内置 2FA 实时倒计时与强密码生成器、支持 `clipboard://pair?...` 配对码登录，密钥仅驻留 `chrome.storage.session` 内存且 15 分钟自动锁定。
- **修复 Android CI 构建（v0.1.17 无 Release）**：升级 Android Gradle Plugin `9.1.0` → `9.1.1` 与 Gradle `9.3.1` → `9.5.0` 以适配 Flutter 3.50.1；完整包含 v0.1.17 的全部功能（Office/CSV 预览、E2EE 密码库、分享提取码/阅后即焚、图片缩略图/图片同步、扫码配对、回收站/批量/ZIP、文件改名备注/代码高亮、空间统计/备份）。

## v0.1.17（服务端镜像已发布，Android AGP 版本导致无 Release，已由 v0.1.18 完整发布）

- **Office & 表格文档在线预览（Web + 分享页 + Flutter 三端）**：纯 Python 轻量解析（无需 LibreOffice，镜像增重 < 3 MB），支持 `.docx`（标题/段落/富文本样式/列表/表格/嵌入图片）、`.xlsx / .xlsm / .xls / .csv / .tsv`（多工作表切换 + 粘性行列头）、`.pptx`（按放映顺序逐页卡片 + 表格/图片 + 演讲者备注）；旧版 `.doc / .ppt` 与加密文档给出明确提示。
- **端到端加密密码保险箱（类 1Password，Web + Flutter 三端互通）**：客户端本地 `PBKDF2-HMAC-SHA256 + AES-256-GCM` 零知识加密，服务端仅存密文信封（`/api/vault`，支持乐观锁防多端覆盖与账号密码确认重置）。支持账号密码 / 安全笔记 / 卡片 / API 密钥、**内置 TOTP 2FA 动态验证码**（30 秒倒计时）、随机强密码生成器、**导入 1Password（`.1pux` / `.csv`）/ Bitwarden / Chrome**、加密备份导出、30 秒自动清空剪贴板且绝不触发多设备明文同步。
- **分享安全增强**：分享链接支持可选**提取码**与**限次访问 / 阅后即焚**（`max_views=1`），未解锁绝不泄漏正文或文件名。
- **图片缩略图 + 多设备图片剪贴板同步**：列表按需生成并缓存 WebP 缩略图（`/api/items/<uuid>/thumb`）；`clipsync` 新增图片跨设备同步（Web / Mac / iOS / Android）。
- **扫码快速配对登录**：Web 端生成 120 秒一次性配对二维码（`clipboard://pair?...`），手机扫码或客户端粘贴配对码即可免输地址和密码登录。
- **回收站 + 误删撤销 + 批量管理 & 打包 ZIP 下载**：删除默认软删保留 7 天，Toast/SnackBar 支持一键「撤销」；Web 支持多选批量打包下载 ZIP、批量加标签、批量改私有与批量删除。
- **文件备注 / 重命名 + 代码语法高亮**：`PATCH /api/items/<uuid>` 支持文件重命名与备注（支持搜索）；Web 代码文件预览新增纯 DOM 安全语法高亮。
- **空间用量统计 + 一键个人备份 + 端到端加密条目**：账号菜单可查看空间占用并一键导出个人完整备份 ZIP（含 `items.json`、全部文件与已加密密码库）；普通文本也支持勾选「口令端到端加密」。

## 更早的版本（v0.1.13）

- **上传时选择有效期**：1小时 / 1天 / 7天 / 30天 / 永不过期。网页添加文本与上传文件、客户端添加文本 / 选图片 / 选文件 / 剪贴板导入 / 系统分享接收 / 快传都有选择器。默认：**公共 1 天**（每次重置，不记忆），**私有永不过期**。服务器 `/content`、`/upload_file` 都接受 `expires_in`（秒，0 = 永不过期，上限 366 天），未指定时按上面的默认。
- **iOS 分享扩展**：扩展界面不放选择器，使用 App「设置 → 分享扩展默认有效期」（默认永不过期，经 App Group 传给扩展；App Group 不可用时为永不过期）。
- **操作图标分色**（只给图标上色，按钮不变）：收藏琥珀、置顶珊瑚红、分享蓝、标签青绿；未激活为略淡的描边图标，激活为满色实心图标，浅色 / 深色各一套。网页截图：`docs/screenshots/v0.1.13-icons-*.png`。

## v0.1.12

- **修复：公共区上传「失败」**（网页 + 三个客户端）。服务器接口本身正常（curl / 测试均能写入公共区），问题在客户端：网页「添加」面板和客户端添加文本总是默认「私有」，客户端「选图片 / 选文件」更是写死私有，传完还自动跳到「我的私有」——在公共区里上传的东西永远进不了公共区。现在默认跟随当前所在的区（在「公共」里上传就是公共，24 小时过期），网页上传队列以点「上传」时的选择为准（关掉面板也不会掉回私有）。服务器同时加固：公共广播对每个 WebSocket 并发发送 + 2 秒超时，卡死 / 断开的连接不会拖住或拖垮上传请求。
- **客户端加入类型筛选**：全部 / 文本 / 文件 / 收藏，与网页一致（纸与墨分段样式）。
- **多设备剪贴板同步**（参考 [lanecho](https://github.com/zlx2019/lanecho)，MIT，独立重写）：每台设备可开关、选方向（双向 / 只发送 / 只接收），设备列表含在线状态；一次复制只传播一次、回声抑制、LWW；Mac 持续监听，iOS / Android 前台同步（系统限制）。详见 [docs/CLIPSYNC.md](docs/CLIPSYNC.md)。
- 移除 iOS 分享扩展 Info.plist 里写死的个人域名 ATS 例外（`NSAllowsArbitraryLoads` 已覆盖，且扩展走 NWConnection 不经过 ATS）。分享链接本就使用服务器收到请求的 Host。

## v0.1.11

- 修复 v0.1.10 macOS CI 失败：`verify_scheme.sh` 校验 .app 时末行 `[ -n "$work" ] && rm` 返回 1 导致脚本退出码 1（v0.1.10 无 Release）。功能同 v0.1.10。

## v0.1.10

- **点 Bark 推送直接打开 App**：推送的 `url` 参数现在是深链 `clipboard://item/<uuid>`（测试推送 / 无条目时是 `clipboard://home/private`），Bark 支持自定义 URL scheme，所以点推送会进「剪贴板」App 而不是浏览器。App 收到后：切到「我的私有」→ 刷新 → 滚动到并高亮该条；图片 / 视频 / PDF / 压缩包会自动打开预览。冷启动（App 没在运行）和已在运行都支持（冷启动时链接先挂起，首页出现后处理；还没登录则登录后处理；macOS 会把窗口带到前台；已打开的子页面会先返回首页）。
- **可开关**：Bark 设置新增 `open_in_app`（默认开）。Web「账号菜单 → Bark 推送」和客户端「设置 → 点击推送打开 App」都能关；关闭后保持旧行为——推送里是网站的 https 链接。`GET/PUT /api/settings/bark` 返回 / 接收 `open_in_app`（PUT 不带该字段则保持原值）。
- **自定义 scheme 不需要付费开发者账号**：`clipboard://` 是 `CFBundleURLTypes` 里的普通 URL scheme，侧载 / TrollStore 同样可用。已注册：iOS（`CFBundleURLSchemes` = `clipboard`，原有）、macOS（本版新增）、Android（`intent-filter` scheme=`clipboard`，原有）。CI 会解包最终的 unsigned / TrollStore IPA 与 macOS app，校验 Info.plist 里仍有 `clipboard` scheme（`client/tool/verify_scheme.sh`），ldid 签名不会改动它。

## 更早的版本（v0.1.9）

- **App 内 PDF 预览**（iOS / Android / macOS）：带认证下载到本机缓存（进度 / 复用 / 可取消，与视频同一套），用 [`pdfx`](https://pub.dev/packages/pdfx) 渲染（系统原生渲染，无需额外原生配置），支持滚动 / 双指缩放 / 页码，底部仍有分享 / 保存。Web 的 iframe 预览不变。
- **Bark 被 SSRF 检查误拦**：服务器若处于 OpenClash / fake-IP 之类的代理环境，`api.day.app` 会被解析成内网地址（如 `198.18.x.x`、`192.168.x.x`）。现在：**官方域名 `api.day.app` 及其子域名**无论 DNS 解析到什么都放行（含 `198.18.0.0/15`），其它域名仍按 SSRF 规则拦截；IP 字面量（如 `https://198.18.0.1/KEY`）仍会被拦。拦截时的提示会写明「哪个域名解析到了哪个 IP」，并给出可复制的示例。自建在内网的 Bark / 想放行所有内网地址时，给服务器设置环境变量 `CLIP_BARK_ALLOW_PRIVATE=1`：

  ```bash
  docker run -d --name clipboard --restart unless-stopped -p 8100:8099 \
    -e CLIP_BARK_ALLOW_PRIVATE=1 -v clip-data:/data \
    ghcr.io/hackjown/clipboard-online/clipboard-online:latest
  ```
- **版本不一致横幅**：客户端「设置」在服务器版本低于 App（或太旧没有 `/api/version`）时显示红色横幅，写明当前连接的服务器地址与版本，并附可复制的 Docker 更新命令。

## 更早的版本（v0.1.8）

- **分享扩展不再使用 URLSession**：扩展里用 Network.framework 的 `NWConnection` 自己实现了一个极简 HTTP/1.1 客户端（登录 JSON、文本 JSON、文件 multipart 按 256KB 分块从磁盘流式发送；进度 / 取消 / 超时；支持 Content-Length 与 chunked 响应；不跟随重定向）。它是纯 TCP/TLS，不经过 CFNetwork，因此 ATS 无法介入。扩展 Info.plist 另外加了按域名的 `NSExceptionDomains`（与 `NSAllowsArbitraryLoads` 并存）。
- **分享面板错误里带诊断行**：`［诊断］扩展 v版本(build) · bundle · iOS 版本 · App Group 可用/不可用 · 传输=NWConnection · 运行时 ATS 配置=…`，同时写入扩展日志（设置里可见）。读法见 `client/ios/SHARE_EXTENSION.md`。
- **Bark 测试 “Not Found”**：这是 FastAPI 对「不存在的路由」的默认回复，不是我们的 502 文案——最可能是服务器还在旧 Docker 镜像（没有 `/api/settings/bark/test`）。现在 `GET /api/version` 与 `/api/config` 返回 `version` / `features`；客户端设置页显示「客户端版本 / 服务器版本」，遇到裸 404 会提示「服务器版本过旧（x.y.z），请更新 Docker 镜像」。Bark 推送先 `POST {host}/{key}`，404 时回退 `POST {host}/push`（带 `device_key`），并显示 Bark 自己的错误信息；`…/KEY`、`…/KEY/`、`…/KEY/内容`、自建服务器地址都能识别。
- **文本可编辑**：`PATCH /api/items/<uuid>`（仅所有者；`content` / `visibility` / `expires_in` / `tags`；更新 `updated`，分享令牌不变，WebSocket 广播 `update`）。Web 文本卡片「编辑」按钮（⌘/Ctrl+Enter 保存），Flutter 三端文本卡片「编辑」。同时修复了 Web 卡片缓存不随内容变化刷新的问题。

## 更早的版本（v0.1.7）

- **iOS 分享扩展 ATS 根因已定位并修复**：苹果文档规定 iOS 10+/macOS 10.12+ 只要 Info.plist 里同时出现 `NSAllowsArbitraryLoadsForMedia` / `NSAllowsArbitraryLoadsInWebContent` / `NSAllowsLocalNetworking` 任意一个，系统就**忽略** `NSAllowsArbitraryLoads`。我们 v0.1.4–v0.1.6 恰好都带了这些键，所以明文 `http://` 被拦。现在 Runner（iOS / macOS）与分享扩展的 Info.plist 都**只保留** `NSAllowsArbitraryLoads=true`；CI 新增 `client/tool/verify_ats.sh`，逐个检查 IPA 内主 App 与 `.appex`（含 TrollStore IPA）以及 macOS app 的 Info.plist，出现冲突键会让构建失败。
- **首页布局**：「快传」不再内嵌在首页，标签栏旁新增「快传」按钮，点开独立页面（iOS / Android / macOS 主窗口；菜单栏浮窗仍保留紧凑投放区）。
- **主题设置**：三端客户端「设置 → 外观主题」：跟随系统 / 浅色 / 深色（持久化）；Web 账号菜单里也可直接选这三项。
- **Web 上传**：文件选择器去掉 `accept` 限制，任意类型、可多选（旧代码 `image/*,*/*` 在 iOS/部分浏览器只给相册）。
- **压缩包目录预览**（Web + Flutter 三端）：`GET /api/items/<uuid>/archive`、`GET /s/<token>/archive` 返回 `{entries:[{path,size,is_dir,modified,encrypted}], total, total_size, truncated}`。支持 **zip（含 jar/apk/ipa/aar/war）、tar、tar.gz/tgz、tar.bz2、tar.xz**；**不解压、不提供条目内容**；最多 2000 条（超出 `truncated`），>2 GB 的压缩包不检查，压缩 tar 流式读取有 8 秒时间预算；加密 zip 仅显示目录并标记；损坏返回 422；文件名中的 `../`、控制/bidi 字符只当纯文本显示。**7z / rar 暂不支持**（需额外依赖），接口返回 415 与说明。私有/公共/分享/过期规则与下载一致。

## 更早的版本（v0.1.5 / v0.1.6）

- **iOS 安装包怎么选**：
  - **TrollStore** → 用 `clipboard-ios-trollstore.ipa`（CI 用 ldid 伪签，并给主 App 与分享扩展写入 App Group entitlement）。
  - **AltStore / Sideloadly** → 用 `clipboard-ios-unsigned.ipa`，由工具重签（免费 Apple ID 没有 App Group，分享扩展会在分享面板里登录一次后直传，详见 `client/ios/SHARE_EXTENSION.md`）。
- **分享扩展重写**：扩展自己读取分享内容并直接上传到私有区，面板里显示进度与精确错误；不再依赖 App Group / 跳回主 App（旧版在 App Group 不可用时会崩溃）。
- **Bark 推送**：在 iPhone 安装 [Bark](https://github.com/Finb/Bark)，复制其中的设备地址（形如 `https://api.day.app/你的Key`），粘贴到 Web「账号菜单 → Bark 推送」或客户端「设置 → Bark 推送地址」，点「测试」。之后你的**私有**内容被创建时，服务端会异步推送「剪贴板：收到新内容」（文本前 60 字 / 文件名）。侧载或 TrollStore 的 iPhone 同样可用 —— Bark 走自己的 APNs，不依赖本 App 的推送能力。可勾选「不推送本设备发出的内容」（客户端随写入请求发送 `X-Device-Id`）。出于 SSRF 防护，只允许 http/https，且默认拒绝内网 / 回环地址；自建在内网的 Bark 需设置环境变量 `CLIP_BARK_ALLOW_PRIVATE=1`。

## 更早的版本（v0.1.4）

- **Web 文件预览**：图片（缩放、上一张/下一张）、视频 / 音频（HTTP Range，206）、PDF（iframe）、文本 / 代码 / JSON（前 200KB，纯文本渲染）；分享页 `/s/<token>` 同样可预览。内联端点 `GET /download/<name>?inline=1`、`GET /s/<token>/file?inline=1` 仅对白名单类型内联，**html / svg / js 等一律强制下载**，并带 `nosniff` 与 CSP sandbox；私有 / 过期规则不变。
- **客户端**：「纸与墨」主题、媒体预览、新图标、macOS 菜单栏模式，详见 `client/README.md`。

## v0.1.16 — 关掉「监听剪贴板」后本机复制不再进私有列表

- **根因**：多设备同步（clipsync）与 Mac「监听剪贴板」是两套逻辑。同步开启且「记入私有」默认开时，本机每秒读剪贴板并 `POST /api/clipsync`（`save_history=true`），服务器把本机复制写进「我的私有」——与监听开关无关。
- **修复**：本机发出的同步一律不记入私有；「把其他设备同步过来的内容记入我的私有」只在收到远端 clip 时归档（`/content` + `source=clipsync`，按内容去重）。设置文案区分两项功能。
- 监听开关本身一直会停掉 `ClipboardWatch` 定时器；问题不在监听，在 clipsync 记历史。

## v0.1.15

- 与 v0.1.14 功能相同（v0.1.14 的 Android 构建因 AndroidManifest 重复属性失败，**没有发布 Release**）；修复了该重复属性后以 0.1.15 发布。

## v0.1.14 — 剪贴板同步可靠性

- WebSocket 心跳（20s ping / 50s 无消息重连），收到 hello 才算“已连接”；重连后自动补拉最新剪贴板
- 无 WS 时每 5s 轮询兜底（连上时 30s），设备登记每 60s 心跳并回读确认
- Android 回前台等待窗口焦点后再读剪贴板（重试一次）；Android 允许明文 http
- 设置页新增同步状态面板：服务器 / 账号 / 服务器实例 / 本机设备 ID / 实时连接 / 上次发送、接收、拉取 / 最近错误
- 服务器 `/api/version`、`/api/devices` 返回实例 ID；离线文案更清楚（手机只在打开 App 时在线）

