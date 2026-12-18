# How do you draw “I’m listening”?

[Back to Yuki](../README.md) · [中文主页](../README.zh-CN.md) · [Run the demo](guide.md)

Evan Curtis began with a text character and a question about timing. Could Yuki acknowledge someone before speaking? Her answer is a small tilt, led by one ear. In the browser, press **4**. Switch the lead ear and press it again.

![Eight reactions from the ear study, including two flicks, alert, listening, happy, shy, sad and a headpat.](reactions.webp)

## Working from the silhouette

Evan chose the silver hair, blue streak and flower that frame Yuki’s eyes, generated the original art locally and supplied the hand poses. Separating a flat illustration exposed missing areas behind the fringe. The team used generated plates, removed green backing around the pale hair, rebuilt hidden edges and aligned the layers against the reference. A 25-layer portrait became a 33-layer body. The final design added five prop layers plus a separate set of 14 mouth drawings. The tails share a painted layer. They do not each have a simulated skeleton.

<details>
<summary>See the 33-layer body study before the props / 查看道具加入前的 33 层拆分图</summary>

![Separated body, hair, ear, eye, ribbon and tail layers in master coordinates.](sprites.webp)

</details>

The enhanced CutieLab rig anchors the ear base and lets the tip and inner tuft lag. During a blink it draws one closed lid, hiding the whites, iris and reflection for that eye. The fan ribs pivot under the fingers. Each shoulder shows one arm at a time. The orb waits for an open palm and fades before the arm drops.

![The fan unfolds in stages and the white light settles above the open hand.](gestures.webp)

## The blue edge under the lashes

Evan caught a blue sliver as Yuki looked up, even after the blink fix. The diagnostic clue was **when** it appeared. At the edge of a take, the face blended back towards a common rest pose. The iris masks still described the earlier eye position. The partial mismatch exposed a pale strip at the top and blue below the lower lid.

The draw hook now reads each eye white **after** the pose blend, places both iris and reflection masks against its final bounds, renders, then restores the studio values. At 30 fps, frame 47 is the ear flick at 1.57 s. Frames 330 and 411 show the shy reaction at 11.00 s and 13.70 s.

![Eye details before and after the mask correction at frames 47, 330 and 411, plus the rendered browser result.](iris-comparison.webp)

In the original 600-frame portrait check, **119 of 120** blended frames had some mask offset on input. Recorded maximum bounds error after correction was **0** in the rig’s world units. This measures geometry within that capture. Pixel appearance still depends on encoding. These are archived rig measurements, separate from the portable player tests. The fix is visible in the clips. Rebuilding the rig requires the private source workflow.

## Turning a reply into motion

The private desktop experiment connected a live renderer and speech to Project N.E.K.O. The portable edition separates the decision from playback. The optional bridge accepts a reply and one validated cue. It displays the text literally. A motion controller selects a clip and commits its final hand pose before honoring a later request. That prevents a second click halfway through a lift from putting two hands on one shoulder.

| Input / 输入 | Selection / 选择 | Visible result / 效果 |
| --- | --- | --- |
| **4** or `listen` | `listen-left` or `listen-right` | One ear leads the tilt / 歪头时一侧耳朵先动 |
| Hair click or **8** | `headpat` | A brief dip with folded ears / 耳朵垂下，轻轻点头 |
| **F** then **G** | `fan-in` → `add-orb` → `pair` | Hands hold both props / 双手同时持物 |
| **Jump** with both | `pair-jump` → `pair` | The spell follows the palm / 光球跟着手掌起落 |
| **Shy** with both | `pair-out` → `embarrassed` → `pair-in` | Stow, react, restore / 收起道具，做表情，再恢复 |
| Reply or **Talk** | One of four speaking loops | Silent mouth movement, no phoneme mapping / 循环口型 |
| **Esc** | Abort, clear, `idle` | Current turn and pending gesture stop / 中断本轮，恢复待机 |

## 制作手记 · 怎样画出“我在听”？

Yuki 最初是 Evan Curtis 笔下的文字角色。他想让她在开口之前就能回应对方。于是她会先动一只耳朵，再微微歪头。在浏览器里按 **4**，换一侧耳朵再试一次，就能看到差别。

Evan 确定了银发、蓝色挑染和花饰等视觉细节，在本地生成原画，并提供了手臂姿势素材。拆分平面图后，刘海背后露出了原画中看不见的空缺。借助生成式图像工具和程序处理，团队补全遮挡区域，去除浅色发丝边缘的绿幕残色，再按原图对齐。最初的半身像有 25 层，全身版扩展到 33 层，最后再加 5 层道具和一套独立的 14 种嘴形。尾巴共用一个绘制图层。

耳根固定，耳尖与内侧绒毛稍晚跟上。闭眼时只画一层眼睑，同时隐藏对应眼睛的眼白、虹膜和反光。扇骨绕手指后方的支点展开，每侧肩膀只显示一条手臂。手掌摊开后光球才升起，手臂放下前光球先淡出。

修好眨眼后，Evan 发现她抬头时下眼睑仍会漏出一线蓝色。线索藏在动作的首尾。模型向统一待机姿势过渡时，脸的位置变了，虹膜遮罩却还留在原地。现在先完成姿势混合，再按眼白的最终边界更新虹膜和反光遮罩，画完后还原制作软件中的数值。上图对比了第 47、330 和 411 帧（30 帧/秒时分别为第 1.57、11.00 和 13.70 秒）。

原始半身测试共 600 帧，参与混合的 120 帧中有 119 帧在修正前存在偏差。修正后的最大边界误差记录为 0，单位为模型世界坐标。这个数字来自当时的几何测试。便携版直接播放包含修复结果的动画，无法重建原始绑定。

私有桌面原型将实时渲染与语音接入 N.E.K.O.。便携版把动作选择与播放分开。模型只能返回台词和一个允许的动作。播放器先完成正在进行的手势，再执行最新请求。这样即使用户在抬手中途点击，也不会同时出现两条手臂。
