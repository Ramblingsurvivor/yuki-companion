[简体中文](README.zh-CN.md) · [Making Yuki](docs/design.md) · [Developer guide](docs/guide.md) · [N.E.K.O. setup](hosts/README.md)

[![Yuki opens her paper fan and balances a little moon above her palm.](docs/yuki.webp)](https://ramblingsurvivor.github.io/yuki-companion/)

# Yuki · An interactive kitsune by Evan Curtis

**[Try Yuki in your browser](https://ramblingsurvivor.github.io/yuki-companion/)** · [Download v1.0.0 · ZIP, 42 MiB](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-1.0.0.zip) · [Download the trailer · MP4, 88s](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-Showcase-1.0.0.mp4)

Choose **Play scene · 26s**. Yuki lends you a breeze, a little moonlight and a slightly premature jump. The scene is scripted and silent by default. No account or API key required. To play offline, extract the ZIP and open `index.html` in a desktop Chromium browser.

The portable player switches among **33 rendered motions and four hand poses**. The editable rig stays in the studio. I spotted an iris slipping below a lash during a pose change. Moving the mask calculation to the end of the blend corrected it across [all 120 blended frames in the original test](docs/design.md#the-blue-edge-under-the-lashes).

> “How much? I count in tails.”

Yuki has spent thousands of years learning to listen. Her three tails are still working on it. I designed her as a powerful fox spirit who knows when a little teasing will help and when to sit quietly beside you. I wanted her to look as though she was listening even before she answered. Try **Listen**, change **Lead ear**, then try it again. I directed the artwork and motion, prepared the visual inputs and tested each iteration. AI-assisted programming helped turn those decisions into a layered rig, a motion controller and this portable edition.

![The running player, with the fan, orb and scripted conversation visible together.](docs/stage-en.webp)

## Three ways to meet her

| Choose | Start here | What happens |
| --- | --- | --- |
| **Play offline** | Open the extracted [index.html](index.html). | 33 transparent motion clips, headpats, expressions and a bilingual scene. |
| **Talk to Yuki** | From the extracted folder run `node server.mjs --mock` and open the URL printed in the terminal. | Scripted replies prove the connection. [Bring your own local LLM or compatible API](docs/guide.md) for generated dialogue. |
| **Desktop avatar** | Import only `hosts/Yuki` in a separate [Project N.E.K.O. installation](hosts/README.md). | Seven animated PNGTuber states. The host manages dialogue, memory and service settings. |

**Manual demo.** Click **Fan**, then **Orb**. Once the light rises, click **Jump**. Both hands stay up. Click **Talk** for a silent mouth loop, then **Stop** or **Esc** to reset. Click the hair between the ears for a headpat. **Still** holds a static portrait. **简体中文** switches the controls and scene to Mandarin.

**Make her yours.** In the mock session, send “Hello”, open **Personality**, select **Neutral**, choose **Apply & clear**, then send “Hello” again. Yuki’s “Fufufu” gives way to “I’m listening.” The mock only recognizes the word `neutral` in the prompt. Real models receive your full prompt. Changes last until reload. To reuse a prompt, keep a UTF-8 text file outside the release and load it in **Personality**. [Editable samples and setup](docs/guide.md). The motion files stay untouched.

**Privacy.** Opening the extracted file plays the scene without network requests. A hosted demo loads the page and motion files from its static host. It has no chat backend. Chat keeps up to four prior exchanges in the page. Local mode passes them to your model service. API mode sends the prompt and recent messages to the provider you configure. Check the destination shown above the chat before sending. Charges may apply. Keep your API key in the terminal. Optional read-aloud uses a matching voice marked local by the browser. No microphone, bundled voice, saved transcript or persistent memory. The separate N.E.K.O. app has its own data policies.

## What’s in the download

The original rig uses CutieLab 1.0.0 with custom ear, eye, mouth and prop controls. This release plays its rendered motions at 720 × 900, 30 fps. It contains no Live2D/Cubism model, editable rig, studio runtime or N.E.K.O. patch. The mouth loop illustrates speech without phoneme matching. [Controls, limits and reproducible checks](docs/guide.md) · [Credits and sources](docs/credits.md)

[Yuki-1.0.0.zip](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-1.0.0.zip) contains the player, desktop avatar, code, guides and tests. [The 88-second film](https://github.com/Ramblingsurvivor/yuki-companion/releases/download/v1.0.0/Yuki-Showcase-1.0.0.mp4) features the original instrumental score *A Borrowed Moon* and selectable English and Simplified Chinese subtitles. The [release page](https://github.com/Ramblingsurvivor/yuki-companion/releases/tag/v1.0.0) includes separate SRT files and SHA-256 checksums.

**Tested on Linux.** Ubuntu 25.10 x86-64, headless Brave 1.100.58 (Chromium 158.0.8127.42). Optional bridge and tests use Node.js 24.22.2 with built-ins only. The standalone page needs JavaScript and transparent VP9 WebM playback. Host tests used [N.E.K.O. 0.9.1 at 0b763dd](https://github.com/Project-N-E-K-O/N.E.K.O/tree/0b763dd41cda3a7852e0d21dd0882e1bd2eda823) components in isolation. Windows, macOS, phones, full host setup, physical speech playback and live inference remain unverified.

- **Blank stage or black rectangle?** Extract the whole folder, keep `media/` beside `index.html` and try the tested browser. If reduced motion is on, choose **Animate**.
- **No chat field?** Open the terminal’s URL instead of the file. No URL? Check `node --version` against 24.22.2 and start with `--mock`. **Talk** previews mouth movement only.
- **Remove** by closing the tab, stopping any bridge with Ctrl+C and deleting the extracted folder. Remove a separately imported avatar [inside N.E.K.O.](hosts/README.md)

## Licensing

[Apache 2.0](LICENSES/Apache-2.0.txt) covers the independent software. [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.md) covers Yuki’s character materials, animations, sample personalities and film. You can customize and share those materials noncommercially with credit and ShareAlike. [Credited monetized videos and streams](LICENSES/Creator-Permission.md) have separate permission. Selling Yuki or modified versions, commercially redistributing the assets or including them in commercial products requires separate permission. [Full terms and file coverage](LICENSE.md).
