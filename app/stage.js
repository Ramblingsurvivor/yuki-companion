'use strict'
const $ = id => document.getElementById(id)
const actor = $('actor')
const dialog = document.querySelector('dialog')
const params = new URLSearchParams(location.search)
const hosted = location.protocol === 'https:' ||
  (location.protocol === 'http:' && location.hostname !== '127.0.0.1')
const overlay = params.get('overlay') === '1'
const cues = [...document.querySelectorAll('[data-cue]')]
const buttons = Object.fromEntries(cues.map(b => [b.dataset.cue, b]))
const labels = [...document.querySelectorAll('[data-zh]')]
for (const label of labels) label.dataset.en = label.textContent

let zh = params.get('lang') === 'zh'
let side = 'left', mode = 'offline', profile = 'yuki', apiOrigin = ''
let promptText = window.YukiProfiles[profile]
let historyWindow = [], timers = [], controller, speech, voiceEnabled = false
let player
const t = (en, cn) => zh ? cn : en

function mount() {
  if (!player) {
    $('notice').textContent = ''
    window.yuki = player = mountYuki(actor)
  }
  $('pause').textContent = t('Still', '静止')
  return player
}

function updateSide() {
  $('side').textContent = side === 'left' ? t('Lead ear · Left', '先动左耳') : t('Lead ear · Right', '先动右耳')
  $('side').setAttribute('aria-pressed', side === 'right')
}

function display(question, answer) {
  $('question').textContent = question
  $('answer').textContent = answer
  $('story').scrollTop = 0
}

function greeting() {
  display('', t(...window.YukiGreetings[profile]))
}

function localize() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  labels.forEach(el => { el.textContent = zh ? el.dataset.zh : el.dataset.en })
  $('mode').textContent = {
    offline: hosted ? t('Web demo · scripted', '网页演示 · 预设台词') : t('Offline · scripted', '离线 · 预设台词'),
    mock: t('Mock chat · scripted', '模拟对话 · 预设回复'),
    local: t('Local model', '本机模型'),
    api: t('LLM API · ', '大模型 API · ') + apiOrigin
  }[mode]
  $('language').textContent = t('简体中文', 'English')
  $('pat').ariaLabel = t('Headpat', '摸头')
  $('message').ariaLabel = t('Message', '消息')
  $('message').placeholder = mode === 'mock' ? t('Type to try a mock reply', '输入文字试试模拟回复') :
    mode === 'api' ? t('Ask your model · fees may apply', '发送给模型，可能收费') : t('Ask the local model', '问问本机模型')
  $('download').hidden = !hosted
  $('chat').hidden = mode === 'offline'
  $('offline').hidden = mode !== 'offline'
  $('pause').textContent = player ? t('Still', '静止') : t('Animate', '播放')
  $('guidance').textContent = {
    offline: hosted ? t('This demo uses fixed lines. For chat, download and extract Yuki, then follow the README. Your edits stay on this page.',
      '网页演示使用预设台词。要体验对话，请下载并解压 Yuki，再按中文说明操作。编辑内容只保留在当前页面。') :
      t('This scene uses fixed lines. Prompts affect chat only. To try a simulated reply, run node server.mjs --mock from this folder, then open the printed URL. See README for model setup.',
      '小剧场台词固定，提示词只影响对话。要试用模拟对话，请在本目录运行 node server.mjs --mock，再打开终端显示的网址。接入模型请看中文说明。'),
    mock: t('Simulation only. “neutral” in the prompt switches to a second scripted reply.',
      '这里只模拟对话。提示词中含有英文单词 neutral 时，会改用另一组预设回复。'),
    local: t('The prompt and up to nine messages go to your local model service. Check its privacy settings.',
      '提示词和最多九条消息会发给本机模型服务。请检查该服务的隐私设置。'),
    api: t(`Sending shares this prompt and up to nine messages with ${apiOrigin}. Charges may apply. Keep your API key out of the prompt.`,
      `发送时会把提示词和最多九条消息交给 ${apiOrigin}，可能产生费用。请勿在提示词中填写 API 密钥。`)
  }[mode]
  updateSide()
}

function later(ms, fn) {
  timers.push(setTimeout(fn, ms))
}

function speaking(value) {
  player?.setSpeaking(value)
  buttons.speak.setAttribute('aria-pressed', Boolean(player && value))
}

function stopVoice() {
  if (!speech) return
  speech.onend = speech.onerror = null
  speech = null
  try { window.speechSynthesis.cancel() } catch { /* Voice service disconnected. */ }
}

function interrupt(reset = false) {
  timers.forEach(clearTimeout)
  timers = []
  if (controller) {
    controller.abort()
    greeting()
  }
  controller = null
  $('send').disabled = false
  stopVoice()
  if (player?.inScene) greeting()
  if (reset || player?.inScene) player?.stop()
  speaking(false)
  $('notice').textContent = ''
}

function still() {
  interrupt()
  player?.destroy()
  window.yuki = player = null
  $('pause').textContent = t('Animate', '播放')
  for (const b of cues) {
    b.classList.remove('active')
    if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', false)
  }
}

// The recorded mouth loop marks the length of the turn. It cannot articulate
// arbitrary phonemes. Never select a voice the browser marks as remote.
function readAloud(text, done) {
  const finish = () => {
    stopVoice()
    done()
  }
  const noVoice = () => {
    $('notice').textContent = t('On-device voice unavailable. Playing silently.', '本机语音不可用，使用静音模式。')
  }
  if (voiceEnabled) {
    try {
      const lang = /\p{Script=Han}/u.test(text) ? 'zh' : 'en'
      const voice = window.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith(lang))
      if (voice) {
        const line = speech = new SpeechSynthesisUtterance(text)
        line.voice = voice
        line.lang = voice.lang
        line.onend = () => { if (speech === line) finish() }
        line.onerror = () => { if (speech === line) { noVoice(); finish() } }
        window.speechSynthesis.speak(line)
        later(60000, () => { if (speech === line) finish() })
        return true
      }
    } catch {
      stopVoice()
    }
    noVoice()
  }
  return false
}

function say(text) {
  speaking(true)
  const finish = () => speaking(false)
  if (!readAloud(text, finish)) later(Math.min(9000, 2200 + text.length * 45), finish)
}

function cue(name, direction = side) {
  const p = mount()
  if (name === 'pair' || name === 'clear') p.setProps({fan: name === 'pair', orb: name === 'pair'})
  else if (name === 'fan' || name === 'orb') p.setProps({[name]: true})
  else p.trigger(name, direction)
}

function manual(name) {
  const wasSpeaking = player?.speaking && !player.inScene
  interrupt()
  const p = mount()
  if (name === 'speak') speaking(!wasSpeaking)
  else p.trigger(name, side)
}

function playScene() {
  interrupt(true)
  mount().playScene((index, talking) => {
    const [question, answer] = window.YukiScene[index][zh ? 1 : 0]
    display(question, talking ? answer : '')
    if (talking && voiceEnabled) return new Promise(resolve => {
      if (!readAloud(answer, resolve)) resolve()
    })
  }, greeting)
}

actor.addEventListener('yukiprops', ({detail}) => {
  for (const k of ['fan', 'orb']) buttons[k].setAttribute('aria-pressed', detail[k])
})
actor.addEventListener('yukichange', ({detail}) => {
  buttons.speak.setAttribute('aria-pressed', Boolean(player?.speaking))
  for (const b of cues) b.classList.toggle('active', detail.split('-')[0] === b.dataset.cue)
})
actor.addEventListener('yukierror', ({detail}) => {
  still()
  $('notice').textContent = t('Cannot play', '无法播放') + ' media/' + detail + '.webm. ' +
    t('Extract the complete ZIP and use a browser with VP9 support.', '请完整解压并使用支持 VP9 的浏览器。')
})
for (const b of cues) b.onclick = () => manual(b.dataset.cue)
$('pat').onclick = () => manual('headpat')
$('side').onclick = () => { side = side === 'left' ? 'right' : 'left'; updateSide() }
$('pause').onclick = () => player ? still() : mount()
$('play').onclick = playScene
$('stop').onclick = () => { interrupt(true); greeting() }
$('language').onclick = () => {
  interrupt(true)
  zh = !zh
  localize()
  greeting()
}

function showSettings() {
  interrupt(true)
  $('prompt').value = promptText
  $('profile').value = profile
  $('voice').checked = voiceEnabled
  clearImport()
  try { window.speechSynthesis?.getVoices() } catch { /* Optional service. */ }
  dialog.showModal()
}
$('connect').onclick = () => {
  interrupt(true)
  $('setup').showModal()
}
$('dismiss').onclick = () => $('setup').close()
$('settings').onclick = showSettings
// A replacement file, manual edit or profile change supersedes a pending
// read. Never let an invalid import silently submit the previous prompt.
let importVersion = 0
function clearImport() {
  ++importVersion
  $('file-error').textContent = ''
  $('load').value = ''
  $('apply').disabled = false
}
dialog.onclose = clearImport
$('prompt').oninput = clearImport
$('profile').onchange = () => {
  clearImport()
  $('prompt').value = window.YukiProfiles[$('profile').value]
}
$('load').onchange = async () => {
  const file = $('load').files[0]
  if (!file) return clearImport()
  const version = ++importVersion
  $('apply').disabled = true
  $('file-error').textContent = t('Reading file…', '读取中……')
  try {
    if (file.size > 12000) throw Error()
    const value = new TextDecoder('utf-8', {fatal: true}).decode(await file.arrayBuffer()).trim()
    if (!value || value.length > 3000) throw Error()
    if (dialog.open && version === importVersion) {
      $('prompt').value = value
      $('file-error').textContent = ''
      $('apply').disabled = false
    }
  } catch {
    if (dialog.open && version === importVersion) {
      $('file-error').textContent = t('Import failed. Choose nonempty UTF-8 text (up to 3,000 characters), edit the prompt or switch profiles.',
        '导入失败。请改选不超过 3000 字符的非空 UTF-8 文本，或直接编辑提示词、切换角色。')
    }
  }
}
$('cancel').onclick = () => dialog.close()
$('preferences').onsubmit = event => {
  event.preventDefault()
  if ($('apply').disabled) return
  if (!$('prompt').value.trim()) return $('prompt').focus()
  profile = $('profile').value
  promptText = $('prompt').value.trim()
  voiceEnabled = $('voice').checked
  historyWindow = []
  $('message').value = ''
  greeting()
  dialog.close()
}

$('chat').onsubmit = async event => {
  event.preventDefault()
  const content = $('message').value.trim()
  if (!content || mode === 'offline' || controller) return
  interrupt(true)
  const turn = controller = new AbortController()
  const messages = [...historyWindow, {role: 'user', content}]
  $('message').value = ''
  $('send').disabled = true
  display(content, t('Thinking…', '想一想……'))
  let reply
  try {
    const res = await fetch('/chat', {
      method: 'POST', signal: turn.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt: promptText, messages})
    })
    if (!res.ok) throw Error()
    reply = await res.json()
  } catch {
    if (turn.signal.aborted) return
    display(content, t('No reply. Check the bridge, model or key, then retry.',
      '没有收到回复。请检查服务、模型或密钥，然后重试。'))
    if (!$('message').value) $('message').value = content
    return
  } finally {
    if (controller === turn) {
      controller = null
      $('send').disabled = false
    }
  }
  // A media failure must never invite a second submission of a paid turn.
  if (turn.signal.aborted) return
  const {text, gesture, side} = reply
  historyWindow = [...messages, {role: 'assistant', content: text}].slice(-8)
  display(content, text)
  if (player && gesture !== 'idle') cue(gesture, side)
  say(text)
}

window.addEventListener('keydown', e => {
  if (dialog.open || $('setup').open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') return $('stop').click()
  if (e.target.matches('input,textarea,select')) return
  const key = e.key.toLowerCase()
  if (key === ' ' && e.target.matches('button')) return
  const name = {f:'fan', g:'orb', s:'speak', ' ':'jump', '1':'twitch', '2':'double', '3':'alert',
    '4':'listen', '5':'happy', '6':'embarrassed', '7':'sad', '8':'headpat'}[key]
  if (name) { e.preventDefault(); manual(name) }
})
window.addEventListener('pagehide', () => {
  still()
  dialog.close()
  $('setup').close()
  historyWindow = []
  profile = 'yuki'
  promptText = window.YukiProfiles.yuki
  voiceEnabled = false
  $('preferences').reset()
  $('chat').reset()
  greeting()
})
if (overlay) document.body.classList.add('overlay')
if (overlay || !matchMedia('(prefers-reduced-motion: reduce)').matches) mount()
localize()
greeting()
if (!overlay && location.protocol === 'http:' && location.hostname === '127.0.0.1') {
  fetch('/mode').then(res => res.json()).then(info => {
    if (info.mode === 'api') apiOrigin = new URL(info.origin).origin
    if (['local', 'api', 'mock'].includes(info.mode)) {
      mode = info.mode
      localize()
    }
  }).catch(() => { $('notice').textContent = t('Bridge unavailable. Offline scene ready.', '服务未连接。可播放离线小剧场。') })
}
