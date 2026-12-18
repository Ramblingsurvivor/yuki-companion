// Optional integration check. Requires Playwright and an installed Chromium
// or Brave executable in YUKI_BROWSER. No browser downloads or live providers.
'use strict'
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const path = require('node:path')
const { createInterface } = require('node:readline')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const root = path.resolve(__dirname, '..')
const file = pathToFileURL(path.join(root, 'index.html')).href
const talk = '[data-cue="speak"]'
const state = (page, id) => page.locator(`#actor[data-state="${id}"]`).waitFor()

async function playing(page) {
  await state(page, 'idle')
  await page.waitForFunction(() => {
    const v = document.querySelector('#actor video:not([hidden])')
    return v && !v.paused && v.currentTime > 0 && v.videoWidth > 0
  })
}

async function still(page) {
  assert.equal(await page.getAttribute('#actor', 'data-state'), 'still')
  assert.equal(await page.getAttribute(talk, 'aria-pressed'), 'false')
  assert.equal(await page.textContent('#pause'), 'Animate')
}

async function chat(page, message, gesture) {
  await page.fill('#message', message)
  const [response] = await Promise.all([
    page.waitForResponse(new URL('/chat', page.url()).href), page.click('#send')
  ])
  assert.equal(response.status(), 200)
  const reply = await response.json()
  assert.equal(reply.gesture, gesture)
  await page.waitForFunction(text => document.querySelector('#answer').textContent === text, reply.text)
  return reply.text
}

async function cancelLateReply(page) {
  // Freeze the actual mock response at the JSON boundary. Release it *after*
  // Stop to exercise the race where the HTTP request has already succeeded.
  const greeting = await page.textContent('#answer')
  await page.evaluate(() => {
    const original = window.fetch
    window.fetch = async (...args) => {
      window.fetch = original
      const response = await original(...args)
      const data = await response.json()
      return { ok: response.ok, json: () => new Promise(resolve => {
        window.finishReply = () => { resolve(data); return args[1].signal.aborted }
      }) }
    }
  })
  await page.fill('#message', 'Please wait')
  await page.click('#send')
  await page.waitForFunction(() => typeof window.finishReply === 'function')
  assert.equal(await page.isDisabled('#send'), true)
  await page.click('#stop')
  assert.equal(await page.evaluate(() => window.finishReply()), true)
  assert.equal(await page.textContent('#answer'), greeting)
  assert.equal(await page.isEnabled('#send'), true)
  assert.equal(await page.getAttribute(talk, 'aria-pressed'), 'false')
}

async function verifyScene(page) {
  const beats = [
    ['listen-left', 'speak', /borrow a little luck/, /count in tails/],
    ['fan-in', 'fan-speak', /first try/, /gentle breeze/],
    ['add-orb', 'pair-speak', /get stuck/, /little moonlight/],
    ['pair-jump', 'pair-speak', /Ready/, /feet went early/]
  ]
  const clips = [...beats.flatMap(([motion, speech]) => [motion, speech]), 'pair-out']
  // Capture native media completion separately from the player's display
  // events. A sequence of correct starts alone can hide truncated takes.
  await page.evaluate(() => {
    const actor = document.querySelector('#actor')
    const trace = window.sceneTrace = []
    actor.addEventListener('yukichange', ({ detail }) => trace.push('show ' + detail))
    actor.addEventListener('ended', event => {
      const video = event.target
      if (!event.isTrusted || !video.ended || video.hidden) return
      const file = new URL(video.currentSrc).pathname.split('/').pop()
      trace.push('end ' + file.replace(/\.webm$/, ''))
    }, true)
  })
  await page.click('#play')
  for (const [motion, speech, question, answer] of beats) {
    await state(page, motion)
    assert.match(await page.textContent('#question'), question)
    assert.doesNotMatch(await page.textContent('#answer'), answer)
    if (motion === 'listen-left') {
      // A stalled decoder must also hold the dialogue past the old 3.8 s cue.
      const video = page.locator('#actor video:not([hidden])')
      await video.evaluate(v => v.pause())
      await page.waitForTimeout(4100)
      assert.equal(await page.getAttribute('#actor', 'data-state'), motion)
      assert.match(await page.textContent('#question'), question)
      assert.doesNotMatch(await page.textContent('#answer'), answer)
      await video.evaluate(v => v.play())
    }
    await state(page, speech)
    assert.match(await page.textContent('#answer'), answer)
  }
  await state(page, 'pair-out')
  await playing(page)
  assert.equal(await page.textContent('#question'), '')
  const trace = await page.evaluate(() => window.sceneTrace)
  assert.deepEqual(trace.slice(trace.indexOf('show listen-left')), [
    ...clips.flatMap(name => ['show ' + name, 'end ' + name]), 'show idle'
  ])
  console.log('PASS stalled playback, synchronized lines and all nine complete scene takes')

  // Replay from the start and cancel. A late cue must not revive the scene.
  await page.click('#play')
  await state(page, 'listen-left')
  await page.keyboard.press('Escape')
  await playing(page)
  await page.waitForTimeout(4000)
  await playing(page)
  assert.equal(await page.textContent('#question'), '')
  console.log('PASS replay, interruption and return to idle')
}

async function verify(browser, url) {
  const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'no-preference' })
  context.setDefaultTimeout(10000)
  const errors = []
  const folder = new URL('.', file).href
  await context.route('**/*', route => {
    const target = route.request().url()
    if (target.startsWith(url) || target.startsWith(folder)) return route.continue()
    errors.push('Unexpected request')
    return route.abort()
  })
  await context.routeWebSocket('**/*', socket => { errors.push('Unexpected WebSocket'); socket.close() })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(file)
  await playing(page)
  await page.click('#connect')
  await page.locator('#setup[open]').waitFor()
  assert.ok(await page.isHidden('#download'))
  await page.click('#dismiss')
  await page.locator('#setup').waitFor({ state: 'hidden' })
  console.log('PASS local file playback and chat setup')

  await verifyScene(page)

  await page.goto(url)
  await playing(page)
  await page.locator('#message').waitFor()
  await cancelLateReply(page)
  await chat(page, 'Hello', 'happy')
  await state(page, 'happy')
  await page.click('#pause')
  await chat(page, 'Hello again', 'happy')
  await still(page)
  await page.click('#pause')
  await playing(page)
  await page.click('#settings')
  await page.selectOption('#profile', 'neutral')
  assert.match(await page.inputValue('#prompt'), /neutral/i)
  const load = text => page.setInputFiles('#load', {
    name: 'sample.txt', mimeType: 'text/plain', buffer: Buffer.from(text)
  })
  await load(' ')
  await page.locator('#file-error').filter({ hasText: 'Import failed' }).waitFor()
  assert.ok(await page.isDisabled('#apply'))
  await page.selectOption('#profile', 'yuki')
  assert.equal(await page.textContent('#file-error'), '')
  assert.ok(await page.isEnabled('#apply'))

  // Hold one file read until a newer human edit is visible.
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer
    File.prototype.arrayBuffer = function () {
      File.prototype.arrayBuffer = read
      return new Promise(resolve => { window.continueRead = async () => resolve(await read.call(this)) })
    }
  })
  await load('Stale version')
  await page.waitForFunction(() => typeof window.continueRead === 'function')
  assert.ok(await page.isDisabled('#apply'))
  await page.fill('#prompt', 'Use this one instead.')
  await page.evaluate(() => window.continueRead())
  await page.waitForFunction(() => !document.querySelector('#apply').disabled)
  assert.equal(await page.inputValue('#prompt'), 'Use this one instead.')
  await page.selectOption('#profile', 'neutral')
  await load('Neutral · 请简短回答。')
  await page.waitForFunction(() => document.querySelector('#prompt').value === 'Neutral · 请简短回答。')
  assert.equal(await page.textContent('#file-error'), '')
  await page.click('#preferences .primary')
  assert.equal(await chat(page, '你好', 'listen'), require('../app/replies.json').neutral.zh)
  await state(page, 'listen-right')
  console.log('PASS cancelled reply, mock chat, Still, Animate and Neutral profile')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('#message').waitFor()
  await still(page)
  await chat(page, 'Hello', 'happy')
  await still(page)
  const idle = url + 'media/idle.webm'
  await page.route(idle, route => route.abort())
  await page.click('#pause')
  await page.locator('#notice').filter({ hasText: 'idle.webm' }).waitFor()
  await still(page)
  await page.unroute(idle)
  await page.click('#pause')
  await playing(page)
  assert.equal(await page.textContent('#notice'), '')
  await context.close()
  assert.deepEqual(errors, [])
  console.log('PASS reduced motion, failed media and retry')
}

async function main() {
  const executablePath = process.env.YUKI_BROWSER
  assert.ok(executablePath && path.isAbsolute(executablePath), 'Set YUKI_BROWSER to an absolute executable path.')
  const server = spawn(process.execPath, ['server.mjs', '--mock'], {
    cwd: root, env: {}, stdio: ['ignore', 'pipe', 'inherit']
  })
  let browser
  try {
    const output = createInterface({ input: server.stdout })
    const [url] = await once(output, 'line', { signal: AbortSignal.timeout(10000) })
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
    browser = await chromium.launch({
      executablePath, headless: true,
      // Only opt out of nested sandboxing inside an isolated test container.
      chromiumSandbox: process.env.YUKI_OUTER_SANDBOX !== '1',
      args: ['--disable-gpu', '--disable-background-networking', '--disable-component-update',
        '--disable-sync', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
    })
    await verify(browser, url)
  } finally {
    server.kill()
    await browser?.close()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
