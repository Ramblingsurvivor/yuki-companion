# Connect and reproduce / 接入与复现

[English](../README.md) · [中文](../README.zh-CN.md) · [Motion map / 动作映射](design.md) · [Desktop avatar / 桌面形象](../hosts/README.md)

## 1 · Reproduce the scene

Open the extracted page or a hosted copy and choose **Play scene · 26s**. With voice off, the nine clips contain 25.6 seconds of motion. Yuki listens, opens her fan, adds the orb and jumps. Each gesture plays through before its reply appears. Each reply gets a full four-second speaking take. She puts both props away before returning to rest. A slow download or a paused tab can extend the scene. **Esc** stops it, and **Play scene** restarts from the beginning.

| You | Yuki |
| --- | --- |
| Can I borrow a little luck? | How much? I count in tails. |
| Just enough for a first try. | One gentle breeze to get you started. |
| And if I get stuck? | A little moonlight. For the parts you can’t see yet. |
| Ready? | On three. One, two… oh, my feet went early. |
| 能借我一点好运吗？ | 要多少呀？我一般用尾巴来数。 |
| 够我迈出第一步就行。 | 那就先送你一缕顺风。 |
| 要是卡住了呢？ | 再借你一捧月光，照照还没看清的地方。 |
| 准备好了吗？ | 数到三就跳。一、二……哎呀，脚先跑了。 |

Press **1–8** for flick, double flick, alert, listen, happy, shy, sad and headpat. **Lead ear** chooses the viewer’s side for 1, 2 and 4. **F/G** toggle fan and orb. **S** toggles the silent speaking loop. **Space** jumps when focus is outside controls. Shortcuts are disabled in text fields except **Esc**. Another motion cancels the scripted scene or pending response. A one-shot finishes before the most recent queued reaction plays. You may notice a small pose change when cutting out of a loop.

## 2 · Choose one chat mode

Use [Node.js](https://nodejs.org/en/download) 24.22.2 as tested. No package install, GPU, Python or N.E.K.O. needed. Run one command at a time in a terminal in the extracted folder. Open the **first URL printed by that command**. Keep the terminal running. Ctrl+C exits. Closing a tab alone leaves the bridge running.

```sh
node --version
node server.mjs --mock
```

Try “Hello” and “你好”. The mock returns a scripted happy cue or a right-ear listening cue when the prompt contains the standalone word `neutral`. The language follows the presence of Han characters. **Personality → Apply & clear** resets the conversation. File and server tabs do not share settings. First open the printed URL, then apply your personality in the chat tab. For a reusable prompt, save plain UTF-8 text outside the pack. Open **Personality**, select a starting profile, load the text file, review the text and apply. Only the selected text is used, never the filename. It will be sent with your next chat. Avoid personal data and credentials.

Developers can change the sample defaults in [profiles.js](../app/profiles.js) and mock lines in [replies.json](../app/replies.json). Reload the page or restart the bridge respectively. The profiles file is executable JavaScript, tracked in Git and served on loopback. Never paste untrusted text into source code. Backticks and template expressions can change its behavior. The offline scene’s fixed lines are separate from the two prompts.

**Model compatibility.** Both connections send the chosen model ID, a system message followed by chat history, `stream: false` and `max_tokens: 1024`. The server must accept these fields and return text at `choices[0].message.content`. Model IDs can contain up to 128 ASCII letters, digits and the characters `_ . / : + -`. Start with a letter or digit.

**Existing local service.** Replace `demo-model` with the exact installed model ID and set the service port. This adapter expects an already running IPv4 loopback service that accepts OpenAI-style HTTP `POST /v1/chat/completions`, non-streaming JSON, no API key. Port 11434 is the default. It does not download a model or start an inference engine. Check whether your service logs or forwards requests.

```sh
node server.mjs --local demo-model --port 11434
```

**Bring your own LLM API.** Use a service that accepts a non-streaming Chat Completions request, a system message and a bearer key. Ask your provider for the exact model ID and full HTTPS endpoint ending in `/chat/completions`. A base URL alone will fail. Embedded credentials, queries, fragments and redirects are rejected. Check the service’s charges and privacy settings first.

Replace the example URL and model ID with the details from your provider. Run this block in Bash from the extracted folder. The example domain is deliberately inactive. Enter the key at the hidden prompt. It is passed to the bridge in the subshell environment. Keep it out of files, browser fields and command arguments.

```bash
(
  export LLM_API_URL='https://llm.example.invalid/v1/chat/completions'
  read -r -s -p 'LLM API key > ' LLM_API_KEY || exit 1
  printf '\n'
  export LLM_API_KEY
  node server.mjs --api 'your-model-id'
)
```

The terminal prints a local URL and the API destination. Check that destination against your provider before opening the local URL. The same origin appears in the chat panel. The bridge sends the key to that endpoint only when you send a message. Missing settings stop startup. The webpage has no API key field. No provider, subscription or model is bundled. Tests used simulated responses.

**Privacy and limits.** The browser sends your prompt, up to four prior exchanges and the new message to the chosen backend. The bridge appends the output format. Limits are 3,000 / 1,000 / 1,600 UTF-16 units for prompt / user / assistant, 64 KiB per request or model response, one active request and 45 seconds. History stays in the open page until cleared or reloaded. Stop interrupts the request and voice but does not erase previous turns or reverse submitted charges. The bridge checks Host and Origin and binds only to loopback. It has no login. Other software on the same computer could access it. Use a trusted device, never expose the port or tunnel it, and stop the process after use.

**Read aloud.** In Personality, opt in to a browser voice marked local for English or Chinese. Apply, then try a short reply. Without a matching voice the player stays silent. A scene waits for both the animation and its reading to finish. A 60-second safety limit per utterance also applies to chat. Actual sound depends on your installed voices. The player has no microphone input or bundled voice service.

If the bridge reports no reply, check the mode label, model ID, service status, key and quota. Reopen the printed URL after each restart. No dialogue is sent automatically. Use the mock to separate playback issues from model failures.

## 3 · Inspect and extend

[stage.js](../app/stage.js) connects the page to [yuki.js](../app/yuki.js). The [bridge](../server.mjs) serves only the player files. A model can supply text and one cue such as `{"text":"Ready?","gesture":"listen","side":"right"}`. Only exact keys and allowed values trigger motion. Plain prose falls back to idle behavior. Text goes through `textContent`. There is no model-controlled code execution, file access, web search or tool dispatch.

Open `index.html?overlay=1` as a local browser source for a transparent stage. Use `?lang=zh` for Mandarin controls on the normal page. In a developer console, run each line separately and wait for the motion to finish.

```js
window.yuki.setProps({fan: true, orb: true})
window.yuki.trigger('jump')
window.yuki.setSpeaking(true)
window.yuki.setSpeaking(false)
window.yuki.trigger('listen', 'right')
window.yuki.stop()
```

Choose **Animate** first if reduced motion is enabled. The `actor` element emits `yukichange` (clip name), `yukiprops` (requested hand state) and `yukierror` (missing or undecodable clip). The overlay opts into motion at startup and hides the controls and warnings. Check the normal page first. Reload the overlay to retry after restoring media. In the normal page, chat respects **Still** or reduced motion until you explicitly start motion. An unsupported trigger returns false. A failure restores the portrait. **Animate** retries after you restore a missing file.

```sh
node --test
```

The [player tests](../test/player.test.mjs) use simulated video decoders and check the real file inventory. [Bridge tests](../test/server.test.mjs) use real loopback sockets, temporary storage and fake model responses. No API key or provider is needed. For a manual check, open the player and try the README demo.

**Optional browser regression.** [checks/browser.cjs](../checks/browser.cjs) opens the file and a fresh mock session, pauses the first clip for 4.1 seconds, checks the dialogue against all nine native playback completions, then exercises interruption, late replies, failed and superseded prompt reads, Still, reduced motion and a missing clip followed by recovery. Use Node 24.22.2 with the `playwright` package 1.62.1 available to Node and an installed Chromium-family browser. The command below is for Bash. Replace the example path. No browser download is part of the check.

```bash
YUKI_BROWSER=/path/to/browser node checks/browser.cjs
```

The test defaults to Chromium sandboxing. In our isolated Linux test namespace only, the outer sandbox provided the filesystem and network boundary. The test ran with `YUKI_OUTER_SANDBOX=1` there. Leave this unset on a regular desktop.

## 中文操作指南

**复现。** 解压后打开本地文件，或打开已部署的网页。切换到简体中文，点击**播放小剧场 · 26 秒**。关闭朗读时，九段动画共 25.6 秒。Yuki 依次倾听、展开纸扇、唤出光球、起跳。每个动作完成后才显示回答，随后完整播放四秒口型。最后她收起道具，回到待机状态。网络延迟或标签页暂停可能延长总时长。按 **Esc** 可停止，再点**播放小剧场**可从头播放。

**快捷键。** 数字 **1–8** 依次对应抖耳、抖两下、警觉、倾听、开心、害羞、难过、摸头。可切换第 1、2、4 个动作先动哪一侧耳朵，方向按观众视角。**F/G** 切换纸扇和光球，**S** 切换无声口型。焦点离开控件后按空格跳跃。输入框内仅保留 **Esc**。新动作会中断小剧场或等待中的对话。单次动作播放完再执行最新排队请求。中途切出循环时姿势可能有轻微跳变。

**对话。** 在解压目录使用 Node.js 24.22.2 执行上面的命令，每次只运行一种模式。无需安装依赖包。打开终端输出的第一个网址。保持终端开启，结束后按 Ctrl+C。仅关闭标签页不会关闭服务。

- `node server.mjs --mock` 使用预设回复。消息包含汉字时会用中文。提示词中含独立单词 `neutral` 时换成倾听动作和另一组回复。**角色设定 → 应用并清空**会重置上下文。本地文件页与服务页不共享设置。请先打开终端显示的网址，在新的对话页中应用人设。需要重复使用时，请在发布目录之外保存 UTF-8 纯文本，选好角色后载入，核对再应用。下次发送消息时会附带提示词。请勿填写密钥或隐私信息。[profiles.js](../app/profiles.js) 是纳入版本控制且可通过本机服务读取的可执行脚本，不要把外来文本直接粘贴到源码。小剧场台词与人设互相独立。
- 两种模型接入方式都要求服务接受系统消息、`stream: false` 和 `max_tokens: 1024`，并在 `choices[0].message.content` 中返回文本。模型 ID 须以英文字母或数字开头，可包含英文字母、数字和 `_ . / : + -`，最多 128 个字符。
- `node server.mjs --local demo-model --port 11434` 连接已启动的本机服务。请换成实际模型名和端口。服务须监听 IPv4 回环地址，支持无需密钥的 OpenAI 风格 `POST /v1/chat/completions` 非流式 JSON。程序不会下载或启动模型，请检查服务是否记录或转发内容。
- `node server.mjs --api 'your-model-id'` 使用你选择的大模型 API。服务须兼容非流式 Chat Completions 和 Bearer 密钥认证。上方 Bash 示例中的 `LLM_API_URL` 要换成服务商提供的完整 HTTPS 地址，以 `/chat/completions` 结尾。示例域名不可用。请勿使用带账号、密码、查询参数或片段标识的地址。程序不跟随重定向。将模型名称换成实际 ID，运行整段命令，按提示输入 `LLM_API_KEY`，输入时不会回显。不要在文件、命令参数或网页中填写密钥。配置不完整时服务不会启动。发送前请核对终端与页面显示的目标地址，并确认计费与隐私条款。未接入真实在线模型。

**隐私与故障排查。** 发送时会把提示词、最多四轮历史对话和新消息交给所选服务。提示词、用户输入和回复分别最多为 3000、1000、1600 个 UTF-16 代码单元。请求或模型响应上限为 64 KiB，每次处理一条，45 秒超时。服务仅监听本机，无登录验证，同机其他软件也可能访问。请使用可信设备，勿将端口公开或转发。停止操作不会撤销已提交的费用。刷新页面或应用角色设定可清空上下文。没有回复时检查模式、端口、模型名、服务、密钥和额度，重启后重新打开终端显示的网址。

**朗读。** 在角色设定中勾选本机朗读并应用。仅使用浏览器标记为本地的匹配中英文语音。没有匹配音色时保持静音。小剧场中，动画和朗读都完成后才会进入下一段。为防止语音服务卡住，小剧场和对话每次朗读均设有 60 秒上限。未附带麦克风输入或语音服务。

**开发与测试。** 在地址后加 `?overlay=1` 可使用透明画面。透明模式自动播放，隐藏控件和提示。缺失素材时请先在普通页面排查，恢复后刷新透明页面。普通页面的聊天尊重**静止**及系统减少动态效果设置，手动点击动作即可恢复。上方 JavaScript 示例可在控制台逐行执行。模型只可返回文本和白名单中的一个动作，普通文字不触发额外手势。`node --test` 运行模拟视频解码测试和使用真实本机端口的接口测试，所有模型回复均为模拟。请另按中文主页步骤检查真实画面。可选浏览器测试见上文。需要 Playwright 1.62.1 和已安装的 Chromium 内核浏览器。把示例中的路径换成浏览器可执行文件的绝对路径。在普通桌面环境中请保留默认沙箱设置。
