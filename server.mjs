// Optional single-user bridge. The browser owns the conversation and sends a
// bounded window on each turn. Only a validated animation name comes back.
import replies from './app/replies.json' with { type: 'json' }
import { constants } from 'node:fs'
import { lstat, open } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'

const host = '127.0.0.1'
const usage = 'Usage: node server.mjs --mock | --local MODEL [--port N] | --api MODEL'
const gestures = 'idle twitch double alert listen happy embarrassed sad headpat jump fan orb pair clear'.split(' ')
const format = `Reply in the user's language. Return one JSON object, no markdown:
{"text":"your reply","gesture":"listen","side":"left"}
Keep text under 1600 characters. Choose exactly one gesture from ${gestures.join(', ')}.
Use pair for both props, clear to put them away, idle for no reaction.
Side must be left or right. Never add tools, markup or other fields.`

function apiEndpoint(value) {
  // Reject ambiguous input before URL normalization can strip whitespace,
  // resolve backslashes or hide empty credentials, queries and fragments.
  const url = typeof value === 'string' && URL.parse(value)
  if (!url || !/^https:\/\/[^/]+\//i.test(value) || /[\s\x00-\x1f\x7f\\@?#]/.test(value) ||
      /%(?![\da-f]{2})/i.test(value) || url.port === '0' || !/\/chat\/completions\/?$/.test(url.pathname)) {
    throw Error('Set LLM_API_URL to a trusted HTTPS endpoint ending in /chat/completions.')
  }
  return url
}

export function options(args, env = process.env) {
  const [flag, model, option, port = '11434'] = args
  if (args.length === 1 && flag === '--mock') return { mode: 'mock', model: 'scripted' }
  if (!/^[a-z0-9][a-z0-9_./:+-]{0,127}$/i.test(model ?? '')) throw Error(usage)
  if (args.length === 2 && flag === '--api') {
    const key = env.LLM_API_KEY
    if (typeof key !== 'string' || !/^[!-~]+$/.test(key)) throw Error('Set LLM_API_KEY before starting API mode.')
    const url = apiEndpoint(env.LLM_API_URL)
    return { mode: 'api', model, key, url: url.href, origin: url.origin }
  }
  if (flag === '--local' &&
      (args.length === 2 || (args.length === 4 && option === '--port')) &&
      /^[1-9]\d{0,4}$/.test(port) && Number(port) <= 65535) {
    return { mode: 'local', model, port: Number(port) }
  }
  throw Error(usage)
}

const validText = (s, max) => typeof s === 'string' && s.length <= max && s.trim().length > 0
const exactKeys = (obj, keys) => obj && Object.keys(obj).sort().join(' ') === keys

export function validTurn(data) {
  const list = data?.messages
  return exactKeys(data, 'messages prompt') && validText(data.prompt, 3000) &&
    Array.isArray(list) && list.length <= 9 && list.length % 2 === 1 &&
    list.every((entry, i) => exactKeys(entry, 'content role') &&
      entry.role === (i % 2 ? 'assistant' : 'user') && validText(entry.content, i % 2 ? 1600 : 1000))
}

export function parseReply(raw) {
  if (!validText(raw, 16384)) throw Error('Missing reply')
  const source = raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
  let obj
  try { obj = JSON.parse(source) } catch { /* Plain-text model output. */ }
  const text = (typeof obj?.text === 'string' ? obj.text : typeof obj === 'string' ? obj : source).trim()
  if (!text) throw Error('Empty reply')
  if (exactKeys(obj, 'gesture side text') && validText(obj.text, 1600) &&
      gestures.includes(obj.gesture) && ['left', 'right'].includes(obj.side)) {
    return { text, gesture: obj.gesture, side: obj.side }
  }
  return { text: text.slice(0, 1600).toWellFormed(), gesture: 'idle', side: 'left' }
}

function mockReply({ prompt, messages }) {
  const zh = /\p{Script=Han}/u.test(messages.at(-1).content)
  const neutral = /\bneutral\b/i.test(prompt)
  const text = replies[neutral ? 'neutral' : 'yuki'][zh ? 'zh' : 'en']
  return { text, gesture: neutral ? 'listen' : 'happy', side: neutral ? 'right' : 'left' }
}

async function readJSON(stream, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > limit) throw RangeError('Too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function reply(config, turn, signal, request) {
  if (config.mode === 'mock') return mockReply(turn)
  const api = config.mode === 'api'
  const url = api ? config.url : `http://${host}:${config.port}/v1/chat/completions`
  const headers = { 'Content-Type': 'application/json' }
  if (api) headers.Authorization = `Bearer ${config.key}`
  const messages = [{ role: 'system', content: `${turn.prompt}\n\n${format}` }, ...turn.messages]
  const response = await request(url, {
    method: 'POST', headers, redirect: 'error', signal,
    body: JSON.stringify({ model: config.model, messages, stream: false, max_tokens: 1024 })
  })
  if (!response.ok) {
    await response.body?.cancel()
    throw Error('Model rejected the request')
  }
  const data = await readJSON(response.body, 65536)
  return parseReply(data.choices?.[0]?.message?.content)
}

const files = new Set([
  '/index.html', '/app/style.css', '/app/yuki.js', '/app/stage.js', '/app/profiles.js', '/media/rest.png'
])
for (const clip of [
  'idle', 'speak', 'jump', 'alert', 'happy', 'embarrassed', 'sad', 'headpat',
  'add-fan', 'add-orb', 'drop-fan', 'drop-orb',
  ...['twitch', 'double', 'listen'].flatMap(id => [id + '-left', id + '-right']),
  ...['fan', 'orb', 'pair'].flatMap(id => ['', '-in', '-out', '-jump', '-speak'].map(suffix => id + suffix))
]) files.add('/media/' + clip + '.webm')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webm': 'video/webm' }

// Chromium requests byte ranges while seeking and restarting WebM loops.
async function serve(root, path, req, res) {
  const parts = path.slice(1).split('/')
  let file = root
  for (const part of parts) {
    file = join(file, part)
    if ((await lstat(file)).isSymbolicLink()) throw Error('Link')
  }
  const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  try {
    const info = await handle.stat()
    if (!info.isFile()) throw Error('Not a file')
    const size = info.size
    let start = 0, end = size - 1
    res.setHeader('Accept-Ranges', 'bytes')
    if (req.headers.range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      start = Number(match?.[1])
      end = match?.[2] ? Math.min(end, Number(match[2])) : end
      if (!match || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end()
        return
      }
      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    }
    res.setHeader('Content-Type', types[extname(file)])
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD' || !size) res.end()
    else await pipeline(handle.createReadStream({ start, end }), res)
  } finally {
    await handle.close()
  }
}

export function bridge(config, { root = import.meta.dirname, request = fetch, timeout = 45000 } = {}) {
  let busy = false
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const send = (status, data) => {
      if (res.destroyed) return
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
    }
    const reject = (status, error) => send(status, { error })
    const authority = `${host}:${server.address()?.port}`
    const origin = req.headers.origin
    if (req.headersDistinct.host?.length !== 1 || req.headers.host !== authority ||
        ((origin !== undefined || req.method === 'POST') && origin !== `http://${authority}`)) {
      return reject(403, 'Use this server’s own URL.')
    }
    const path = req.url.split('?', 1)[0] || '/'
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (path === '/mode') return send(200, { mode: config.mode, model: config.model, origin: config.origin })
      const asset = path === '/' ? '/index.html' : path
      if (!files.has(asset)) return reject(404, 'File unavailable.')
      try { await serve(root, asset, req, res) } catch {
        if (!res.headersSent) reject(404, 'File unavailable.')
        else res.destroy()
      }
      return
    }
    if (req.method !== 'POST' || path !== '/chat') return reject(405, 'Method unavailable.')
    if (!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) {
      return reject(415, 'Use JSON.')
    }
    let turn
    try { turn = await readJSON(req.iterator({ destroyOnReturn: false }), 65536) } catch (error) {
      if (error instanceof RangeError) return reject(413, 'Request too large.')
    }
    if (!validTurn(turn)) return reject(400, 'Check your prompt and message lengths.')
    if (busy) return reject(409, 'A reply is in progress.')
    if (res.destroyed) return
    busy = true
    const cancel = new AbortController()
    res.once('close', () => cancel.abort())
    const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(timeout)])
    try {
      send(200, await reply(config, turn, signal, request))
    } catch {
      if (signal.aborted) reject(504, 'Reply timed out.')
      else reject(502, 'Model unavailable. Check the server, model name or key.')
    } finally {
      busy = false
    }
  })
  server.maxConnections = 32
  server.setTimeout(60000, socket => socket.destroy())
  return server
}

if (import.meta.main) {
  try {
    const config = options(process.argv.slice(2))
    const server = bridge(config)
    server.once('error', () => {
      console.error('Unable to start the local server.')
      process.exitCode = 1
    })
    server.listen(0, host, () => {
      console.log(`http://${host}:${server.address().port}/`)
      const destination = config.mode === 'api' ? ' · ' + config.origin : ''
      console.log(`Yuki · ${config.mode}${destination} · Ctrl+C to stop`)
    })
    for (const stop of ['SIGINT', 'SIGTERM']) process.once(stop, () => {
      server.close()
      server.closeAllConnections()
    })
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
