# Yuki in Project N.E.K.O. · 在 N.E.K.O. 中使用 Yuki

[English overview](../README.md) · [中文主页](../README.zh-CN.md) · [Model manifest / 模型清单](Yuki/model.json)

## Try the optional avatar

Click Yuki to see her ears fold. The native PNGTuber folder contains seven transparent, animated WebPs at 480 × 600. It needs a separate [Project N.E.K.O. installation](https://github.com/Project-N-E-K-O/N.E.K.O/releases) with **PNGTuber → Import Folder**. The reference is [0.9.1 at 0b763dd](https://github.com/Project-N-E-K-O/N.E.K.O/tree/0b763dd41cda3a7852e0d21dd0882e1bd2eda823). No patch or CutieLab runtime is required.

1. Extract the release. In your own local N.E.K.O. **Character Manager**, choose **Add NEKO**, give the new profile a unique name and open **Card Model Settings** on its portrait.
2. Choose **PNGTuber → Import → Import Folder**. Select just the extracted **hosts/Yuki** folder containing `model.json` and seven WebPs. The host copies it into its model library.
3. Select **Yuki**. Try **Test Talking** for about two seconds of silent mouth movement. Click the unlocked avatar and drag her. The layered **State Preview** menu stays hidden for this simple pack.
4. Choose **Save Settings** in the model manager and save the character card. To customize her, reopen the card and edit its personality text or use **Add Field**. Copy your preferred wording from the player's **Personality** panel, leaving out gesture instructions. The two apps keep separate settings.

| Host state / 宿主状态 | Yuki’s response / 动作 |
| --- | --- |
| Idle / 待机 | Looks around and blinks / 环顾、眨眼 |
| Talking / 说话 | Cycles through mouth shapes / 轮换口型 |
| Drag / 拖动 | Tilts her head to listen / 歪头倾听 |
| Click / 点击 | Brief headpat reaction / 摸头时短暂压低双耳 |
| Happy / 开心 | Eyes closed, bright smile / 眯眼微笑 |
| Sad / 难过 | Droops her ears / 耳朵耷拉下来 |
| Surprised / 惊讶 | Perks up, lips rounded / 竖起耳朵，嘴巴微张 |

N.E.K.O. chooses when to show each image. Speech can interrupt an emotion. There is no separate angry image, phoneme tracking or independent prop control here. Use the [standalone player](../index.html) for the fan and orb. The folder supplies no voice, chat, memory, keys or provider settings. Check the host's privacy and provider settings before chatting.

**Troubleshooting and removal.** A duplicate name blocks import. Select the existing Yuki if it is the same pack, or use a separate model library. If the folder option is missing, check the [native format guide](https://github.com/Project-N-E-K-O/N.E.K.O/blob/0b763dd41cda3a7852e0d21dd0882e1bd2eda823/docs/frontend/pngtuber.md). To remove the import, switch any cards using Yuki to a different model and save. In the model manager choose **Delete Imported Models**, check only **Yuki** and confirm **Delete Selected**. This leaves card data in the host.

**Test scope.** The pinned import, list and delete functions ran with simulated HTTP objects and temporary storage. The pinned renderer displayed all seven states in an isolated Chromium 158 page. The full desktop app, settings UI and live services were outside these tests.

## 在 N.E.K.O. 中试用

点击 Yuki，看看她的耳朵怎么垂下来。模型文件夹里有七张 480 × 600 的透明 WebP 动图。请先单独[安装 Project N.E.K.O.](https://github.com/Project-N-E-K-O/N.E.K.O/releases)，确认有 **PNGTuber → 导入文件夹** 选项。参考版本为 0.9.1（`0b763dd`），无需打补丁或安装 CutieLab。

1. 解压下载包。在本机 N.E.K.O. 的**角色管理**中选择**新增猫娘**，填写一个未占用的档案名，点击卡面上的**卡面模型设置**。
2. 依次点击 **PNGTuber → 导入 → 导入文件夹**。只选解压出来的 **hosts/Yuki** 文件夹，其中应有 `model.json` 和七张 WebP 动图。宿主会将它们复制到模型库。
3. 选中 **Yuki**，点击**测试说话**，她会无声地动嘴约两秒。解锁后试试点击和拖动她。这个模型使用整张动图切换状态，上表列出了各个动作。分层模型专用的**状态预览**菜单会隐藏。
4. 在模型管理器中点击**保存设置**，再保存角色卡。想换性格时，重新打开角色卡，编辑性格描述或点击**新增设定**。可以从独立播放器的**角色设定**中复制喜欢的人设文字，略去动作指令。两边的设置互相独立。

具体显示哪个动作由 N.E.K.O. 决定。说话可能会打断表情。这个版本没有单独的生气表情，也不会逐音素对口型。想单独控制纸扇和光球，请用[独立播放器](../index.html)。模型文件夹只提供形象和动作。聊天、语音、记忆、密钥和服务商设置均由宿主管理。聊天前请检查宿主的隐私和服务商设置。

**排查与移除**　若提示模型重名，请选用已导入的 Yuki，或在使用独立模型库的全新环境里试用。找不到导入选项时，可参照[官方格式说明](https://github.com/Project-N-E-K-O/N.E.K.O/blob/0b763dd41cda3a7852e0d21dd0882e1bd2eda823/docs/zh-CN/frontend/pngtuber.md)。移除时，先为所有使用 Yuki 的角色换一个模型并保存。然后在模型管理器中点击**删除已导入模型**，仅勾选 **Yuki**，确认**删除选中**。角色卡仍会保留。

**测试范围**　使用模拟 HTTP 对象和临时目录，测试了上述版本的导入、列表和删除函数。在 Chromium 158 的独立页面中，宿主渲染器成功显示了七个状态。尚未在完整桌面应用中操作设置界面或连接在线服务。
