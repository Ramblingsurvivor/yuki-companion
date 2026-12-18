[English](README.md) · [制作手记](docs/design.md) · [开发与接入](docs/guide.md) · [N.E.K.O. 安装指南](hosts/README.md)

[![Yuki 展开纸扇，掌心托起一小团月光。](docs/yuki.webp)](https://ramblingsurvivor.github.io/yuki-companion/?lang=zh)

# Yuki · Evan Curtis 的三尾狐桌面伙伴

**[在浏览器中体验 Yuki](https://ramblingsurvivor.github.io/yuki-companion/?lang=zh)** · [下载 v1.0.0 · ZIP，42 MiB](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-1.0.0.zip) · [下载展示片 · MP4，88 秒](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-Showcase-1.0.0.mp4)

点击**播放小剧场 · 26 秒**。Yuki 会送你一缕顺风，借你一捧月光，最后还会抢拍起跳。台词和动作都已预设，默认静音，无需注册或提供 API 密钥。想离线体验，完整解压 ZIP 后，用桌面版 Chromium 内核浏览器打开 `index.html`，再点击右上角的**简体中文**。

便携版在 **33 段预渲染动画、四种持物姿势**之间切换。可编辑的绑定保留在制作环境中。我发现角色变换姿势时，虹膜会溢出下眼睑。把遮罩计算移到姿势混合之后，[原测试中的 120 个混合帧](docs/design.md#the-blue-edge-under-the-lashes)都通过了边界检查。

> “要多少呀？我一般用尾巴来数。”

Yuki 修行了几千年，早已学会静心倾听。那三条尾巴嘛，还得再练练。我想让这位法力高强的狐仙知道，什么时候该打趣两句，什么时候只要安静地陪着你。她还没开口，你就能看出她在认真听。试试**倾听**，切换先动哪只耳朵，再点一次**倾听**。我负责角色与动作设计、图像素材的准备和筛选，并逐版测试。在 AI 辅助下，我把这些想法做成了分层模型、动作控制器和这个便携版。

![中文播放器实录，画面中同时显示了纸扇、光球和小剧场台词。](docs/stage-zh.webp)

## 三种使用方式

| 想做什么 | 从这里开始 | 可以体验什么 |
| --- | --- | --- |
| **离线互动** | 在解压后的目录里打开 [index.html](index.html)。 | 33 段透明背景动画、摸头、表情和中英双语小剧场。 |
| **和 Yuki 聊天** | 在解压目录打开终端，运行 `node server.mjs --mock`，访问终端显示的网址。 | 先用预设回复验证连接。需要生成式对话时，[接入自备的本机大语言模型或兼容的 API](docs/guide.md)。 |
| **桌面伙伴** | 在另行安装的 [Project N.E.K.O.](hosts/README.md) 中，仅导入 `hosts/Yuki`。 | 七种 PNGTuber 动画状态。对话、记忆和服务配置由宿主管理。 |

**手动演示。** 先点**纸扇**，再点**光球**。等光球升起后点**跳跃**，两件道具都会留在手上。点**口型**预览无声说话动作，点**停止**或按 **Esc** 回到待机。点两耳之间的头发可以摸头。想让她安静待着，可以点**静止**。

**给她换个性格。** 在模拟对话里发送“你好”，打开**角色设定**，选**中性助手**，点击**应用并清空**，再发一次“你好”。第二次回复会以“我在听”开头。模拟模式只检测提示词中是否有英文单词 `neutral`，接入真实模型后会发送完整提示词。页面内的修改刷新后重置。想反复使用同一份提示词，可以在发布目录外保存 UTF-8 文本文件，在**角色设定**中载入。[示例与接入说明](docs/guide.md)。

**隐私。** 直接打开解压后的本地文件即可离线播放。网页版从静态网站加载页面和动作文件，不提供在线对话服务。网页保留最近四轮对话作为上下文。本机模式把信息发给你选择的模型服务，API 模式将提示词和近期消息发给你配置的服务商，可能产生费用。发送前请核对对话框上方的目标地址。API 密钥只在终端设置。朗读功能只选择浏览器标记为本地的匹配语音。播放器不调用麦克风，不附带音色，不保存聊天记录，也没有长期记忆。独立的 N.E.K.O. 有自己的数据处理方式。

## 下载内容与运行环境

原始模型使用 CutieLab 1.0.0 及定制的耳朵、眼睛、嘴形和道具控制。便携版播放由该模型渲染的 720 × 900、30 帧/秒动画。包内没有 Live2D/Cubism 模型、可编辑绑定、制作软件或 N.E.K.O. 补丁。说话时播放循环口型，不会逐音素同步。[控制方法、限制与复现步骤](docs/guide.md) · [分工及来源](docs/credits.md)

[Yuki-1.0.0.zip](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-1.0.0.zip) 内含播放器、桌面形象包、代码、指南和测试文件。另可下载 [88 秒展示片](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-Showcase-1.0.0.mp4)，欣赏原创器乐曲《借一捧月光》（A Borrowed Moon），并切换英文或简体中文字幕。[发布页](https://github.com/Ramblingsurvivor/yuki-companion/releases/tag/v1.0.0)还提供独立的 SRT 字幕文件和 SHA-256 校验值。

**已测环境。** Ubuntu 25.10 x86-64，Brave 1.100.58 无头模式（Chromium 158.0.8127.42）。播放器需启用 JavaScript，浏览器需支持带透明通道的 VP9 WebM。可选的对话服务与测试使用 Node.js 24.22.2，仅依赖内置模块。另在隔离环境中测试了 [N.E.K.O. 0.9.1 的 0b763dd 版本](https://github.com/Project-N-E-K-O/N.E.K.O/tree/0b763dd41cda3a7852e0d21dd0882e1bd2eda823) 相关组件。尚未实测 Windows、macOS、手机、完整宿主安装、实际语音播放或真实模型推理。

- **空白或出现黑底**　请完整解压，确认 `media/` 和 `index.html` 在同一层目录，再试用上面验证过的浏览器。若系统开启了减少动态效果，请点击**播放**。
- **找不到输入框**　请打开终端显示的网址。没有网址输出时，先用 `node --version` 核对版本 24.22.2，再用 `--mock` 启动。**口型**按钮只演示动作。
- **移除**　关闭标签页。如已启动对话服务，在终端按 Ctrl+C，再删除解压目录。单独导入的形象需[在 N.E.K.O. 中移除](hosts/README.md)。

## 许可

独立开发的软件采用 [Apache 2.0](LICENSES/Apache-2.0.txt)。角色素材、动画、示例人设和展示片采用 [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.md)，允许在署名、非商业使用和相同方式共享的条件下修改与分享。[署名的营利性视频和直播](LICENSES/Creator-Permission.md)另有独立授权。出售 Yuki 或其修改版、商业分发素材或将素材用于商业产品，须另行获得许可。详见[许可条款及适用范围](LICENSE.md)。
