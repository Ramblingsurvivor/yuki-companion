import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { setImmediate as settle } from 'node:timers/promises'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../app/yuki.js', import.meta.url), 'utf8')

// Keep each pending play and its original callbacks. Browsers can settle a
// play promise after the same video element has been assigned a different clip.
function stage() {
  const videos = [], plays = [], changes = [], errors = []
  const container = Object.assign(new EventTarget(), {
    dataset: { state: 'still' }, append(video) { videos.push(video) }
  })
  container.addEventListener('yukichange', e => changes.push(e.detail))
  container.addEventListener('yukierror', e => errors.push(e.detail))
  const document = { createElement(tag) {
    assert.equal(tag, 'video')
    return {
      play() {
        this.paused = false
        const job = Promise.withResolvers()
        plays.push({ ...job, src: this.src, end: this.onended, fail: this.onerror })
        return job.promise
      },
      pause() { this.paused = true },
      removeAttribute(key) { delete this[key] },
      load() { assert.equal(this.src, undefined) },
      remove() { this.removed = true }
    }
  } }
  const mount = runInNewContext(script + '\nmountYuki', { document, CustomEvent })
  const player = mount(container)
  assert.equal(videos.length, 2)
  async function show(name, once = false) {
    const job = plays.at(-1)
    assert.equal(job.src, './media/' + name + '.webm')
    job.resolve()
    await settle()
    const visible = videos.filter(v => !v.hidden)
    assert.equal(visible.length, 1)
    assert.equal(visible[0].src, job.src)
    assert.equal(visible[0].loop, !once)
    assert.equal(player.state, name)
    assert.equal(changes.at(-1), name)
    if (once) job.end()
  }
  return { videos, plays, changes, errors, player, show, shot: name => show(name, true) }
}

test('the motion graph reaches all 33 files with exact casing', async () => {
  const { player, plays, show, shot } = stage()
  await show('idle')
  const visited = new Set()
  async function exercise(pose) {
    if (visited.has(pose)) return
    visited.add(pose)
    const prefix = pose === 'idle' ? '' : pose + '-'
    player.setSpeaking(true)
    await show(prefix + 'speak')
    player.trigger('jump')
    await shot(prefix + 'jump')
    await show(prefix + 'speak')
    player.setSpeaking(false)
    await show(pose)
  }
  await exercise('idle')
  for (const [transition, pose] of [
    ['fan-in', 'fan'], ['add-orb', 'pair'], ['drop-fan', 'orb'], ['add-fan', 'pair'],
    ['drop-orb', 'fan'], ['fan-out', 'idle'], ['orb-in', 'orb'], ['orb-out', 'idle'],
    ['pair-in', 'pair'], ['pair-out', 'idle']
  ]) {
    player.setProps({ fan: ['fan', 'pair'].includes(pose), orb: ['orb', 'pair'].includes(pose) })
    await shot(transition)
    await show(pose)
    await exercise(pose)
  }
  for (const name of ['twitch-left', 'twitch-right', 'double-left', 'double-right', 'listen-left',
    'listen-right', 'alert', 'happy', 'embarrassed', 'sad', 'headpat']) {
    assert.equal(player.trigger(...name.split('-')), true)
    await shot(name)
    await show('idle')
  }
  const files = readdirSync(new URL('../media/', import.meta.url), { withFileTypes: true })
    .filter(f => f.isFile() && /\.webm$/i.test(f.name)).map(f => './media/' + f.name)
  assert.equal(files.length, 33)
  assert.deepEqual(new Set(plays.map(p => p.src)), new Set(files))
})

test('stow props, keep the latest queued gesture and resume the requested talking pose', async () => {
  const { player, show, shot } = stage()
  await show('idle')
  player.setProps({ fan: true, orb: true })
  await shot('pair-in')
  await show('pair')
  player.trigger('sad')
  player.trigger('listen', 'right')
  player.trigger('fan')
  player.setSpeaking(true)
  assert.equal(player.queued, 'listen-right')
  assert.deepEqual({ ...player.props }, { fan: false, orb: true })
  await shot('pair-out')
  await shot('listen-right')
  await shot('orb-in')
  await show('orb-speak')
  assert.equal(player.queued, null)
})

test('stop supersedes delayed starts, stale ended events and cancelled play promises', async () => {
  const { player, show, errors, changes, plays } = stage()
  await show('idle')
  assert.equal(player.trigger('../unknown'), false)
  player.setSpeaking(true)
  const talking = plays.at(-1)
  player.trigger('fan')
  const lifting = plays.at(-1)
  player.trigger('jump')
  assert.equal(player.state, 'idle')
  player.stop()
  await show('idle')
  talking.reject(Error('Interrupted'))
  lifting.resolve()
  lifting.end()
  lifting.fail()
  await settle()
  assert.deepEqual(changes, ['idle', 'idle'])
  assert.deepEqual(errors, [])
  assert.equal(player.queued, null)
  assert.equal(player.speaking, false)
  assert.deepEqual({ ...player.props }, { fan: false, orb: false })
})

test('a failed video returns to the still and reports the missing clip once', async () => {
  const { player, videos, plays, show, errors } = stage()
  await show('idle')
  player.trigger('orb')
  const missing = plays.at(-1)
  missing.fail()
  missing.reject(Error('Cannot decode'))
  await settle()
  assert.equal(player.state, 'still')
  assert.ok(videos.every(v => v.hidden && v.paused))
  assert.deepEqual(errors, ['orb-in'])
  assert.equal(player.props.orb, false)
  player.stop()
  await show('idle')
  player.trigger('alert')
  plays.at(-1).reject(Error('Playback denied'))
  await settle()
  assert.deepEqual(errors, ['orb-in', 'alert'])
  assert.equal(player.state, 'still')
})

test('destroy releases both video sources and ignores late events', async () => {
  const { player, videos, plays, changes, errors, show } = stage()
  await show('idle')
  player.trigger('fan')
  const late = plays.at(-1)
  player.setSpeaking(true)
  player.trigger('happy')
  player.destroy()
  player.destroy()
  late.resolve()
  late.end()
  late.fail()
  player.stop()
  player.setSpeaking(true)
  assert.equal(player.trigger('jump'), false)
  await settle()
  assert.equal(player.state, 'still')
  assert.equal(player.speaking, false)
  assert.equal(player.queued, null)
  assert.equal(player.props.fan, false)
  assert.ok(videos.every(v => v.removed && v.paused && !v.src && !v.onerror && !v.onended))
  assert.equal(plays.length, 2)
  assert.deepEqual(changes, ['idle'])
  assert.deepEqual(errors, [])
})

test('a scene waits for a longer voice and ignores its completion after Stop', async () => {
  const { player, show, shot, plays, changes } = stage()
  const voice = [Promise.withResolvers(), Promise.withResolvers()]
  const lines = []
  let finished = false
  await show('idle')
  player.playScene((index, talking) => {
    lines.push([index, talking])
    if (talking) return voice[index].promise
  }, () => { finished = true })
  await shot('listen-left')
  await shot('speak')
  await settle()
  assert.equal(plays.length, 3)
  assert.equal(player.inScene, true)
  voice[0].resolve()
  await settle()
  await shot('fan-in')
  await shot('fan-speak')
  player.stop()
  await show('idle')
  voice[1].resolve()
  await settle()
  assert.equal(player.inScene, false)
  assert.equal(finished, false)
  assert.equal(plays.length, 6)
  assert.deepEqual(changes, ['idle', 'listen-left', 'speak', 'fan-in', 'fan-speak', 'idle'])
  assert.deepEqual(lines, [[0,false], [0,true], [1,false], [1,true]])
})
