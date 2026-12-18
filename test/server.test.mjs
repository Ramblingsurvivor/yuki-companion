import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { bridge, options, parseReply, validTurn } from '../server.mjs'

// All model calls are injected fakes. Only the test browser talks to a
// listening socket, bound to an ephemeral loopback port.
const fake = options(['--mock'], {})
const apiArgs = ['--api', 'studio/example:1']
const apiOrigin = 'https://model.example.invalid:8443'
const apiEnv = { LLM_API_URL: apiOrigin + '/tenant/v2/chat/completions', LLM_API_KEY: 'test-only' }
const turn = (prompt = 'Yuki', content = 'Hello') => ({ prompt, messages: [{ role: 'user', content }] })
const completion = content => Response.json({ choices: [{ message: { content } }] })

async function start(t, config = fake, transport = {}) {
  const server = bridge(config, { request: () => assert.fail('Unexpected model request'), ...transport })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  const get = (path, init) => fetch(origin + path, init)
  const post = (data = turn(), headers = {}, signal) => get('/chat', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: typeof data === 'string' ? data : JSON.stringify(data)
  })
  return { origin, get, post }
}

test('requires an explicit mode and a bounded local endpoint', () => {
  for (const argv of [[], ['--api'], ['--mock', '--api'], ['--local'],
    ['--local', '--port'], ['--local', 'model', '--port'], ['--local', 'm', '--port', '65536'],
    ['--local', 'm', '--port', '0'], ['--local', 'm', '--port', '80@invalid.example']]) {
    assert.throws(() => options(argv, {}))
  }
  assert.equal(options(['--local', 'm:r'], {}).port, 11434)
  assert.equal(options(['--local', 'm:r', '--port', '8090'], {}).port, 8090)
  for (const argv of [[], apiArgs]) {
    const run = spawnSync(process.execPath, [join(import.meta.dirname, '..', 'server.mjs'), ...argv],
      { encoding: 'utf8', env: {}, timeout: 3000 })
    assert.equal(run.status, 1)
    assert.equal(run.stdout, '')
    assert.match(run.stderr, /Usage|LLM_API_KEY/)
  }
})

test('API mode requires an explicit model, a server key and a complete HTTPS endpoint', () => {
  for (const args of [['--api'], ['--api', ''], ['--api', '--port'], ['--api', 'a b'], [...apiArgs, 'extra']]) {
    assert.throws(() => options(args, apiEnv), /Usage/)
  }
  for (const key of [undefined, '', ' ', 'two words', 'bad\r\nheader']) {
    assert.throws(() => options(apiArgs, { ...apiEnv, LLM_API_KEY: key }), /LLM_API_KEY/)
  }
  const url = apiEnv.LLM_API_URL
  for (const value of [undefined, '', 'not a url', apiOrigin, apiOrigin + '/v1', url.replace('https:', 'http:'),
    url.replace('8443', '65536'), url.replace('8443', '0'), url.replace('model.', 'm odel.'),
    url.replace('model.', 'm\nodel.'), url.replace('model.', 'user:pass@model.'), url.replace('model.', '@model.'),
    url.replace('tenant', '%zz'), url.replace('tenant', '\\tenant'), url + '?', url + '#', url + '?x=1', url + '#part']) {
    assert.throws(() => options(apiArgs, { ...apiEnv, LLM_API_URL: value }), /LLM_API_URL/)
  }
  const bad = spawnSync(process.execPath, [join(import.meta.dirname, '..', 'server.mjs'), ...apiArgs],
    { encoding: 'utf8', env: { ...apiEnv, LLM_API_URL: url + '?x=' + apiEnv.LLM_API_KEY }, timeout: 3000 })
  assert.equal(bad.status, 1)
  assert.equal(bad.stdout, '')
  assert.match(bad.stderr, /LLM_API_URL/)
  assert.doesNotMatch(bad.stderr, /tenant|test-only/)
})

test('checks prompt length, role order and the nine-message window', () => {
  const data = turn('x'.repeat(3000), 'x'.repeat(1000))
  const first = data.messages[0]
  const answer = { role: 'assistant', content: 'x'.repeat(1600) }
  data.messages = Array.from({ length: 9 }, (_, i) => i % 2 ? answer : first)
  assert.ok(validTurn(data))
  for (const invalid of [undefined, null, {}, [], turn(' '), turn('x'.repeat(3001)), turn('x', 'x'.repeat(1001)),
    { ...turn(), model: 'untrusted' }, { ...data, messages: [...data.messages, answer, first] },
    { ...data, messages: [first, answer] }, { ...data, messages: [{ role: 'system', content: 'x' }] },
    { ...data, messages: [first, { ...answer, content: answer.content + 'x' }, first] }]) {
    assert.ok(!validTurn(invalid))
  }
})

test('only complete, allowlisted cues invoke animations', () => {
  const right = { text: 'Tada!', gesture: 'pair', side: 'right' }
  assert.deepEqual(parseReply(JSON.stringify(right)), right)
  assert.deepEqual(parseReply('```json\n' + JSON.stringify(right) + '\n```'), right)
  for (const data of [{ ...right, tools: [] }, { ...right, side: 'west' }, { ...right, gesture: 'constructor' }]) {
    assert.deepEqual(parseReply(JSON.stringify(data)), { text: 'Tada!', gesture: 'idle', side: 'left' })
  }
  assert.equal(parseReply('Plain words').text, 'Plain words')
  assert.equal(parseReply('x'.repeat(2000)).text.length, 1600)
  assert.throws(() => parseReply(''))
})

test('mock mode responds in two languages and reflects profile changes', async t => {
  const { get, post } = await start(t)
  assert.deepEqual(await (await get('/mode')).json(), fake)
  const first = await (await post()).json()
  const second = await (await post(turn('Neutral'))).json()
  assert.equal(first.gesture, 'happy')
  assert.equal(second.gesture, 'listen')
  assert.notEqual(first.text, second.text)
  assert.match((await (await post(turn('Yuki', '你好'))).json()).text, /尾巴/)
  assert.match((await (await post(turn('neutral', '你好'))).json()).text, /听/)
})

test('CLI prints a loopback URL and shuts down cleanly', {
  timeout: 5000, skip: process.platform === 'win32' && 'Windows signal handling differs'
}, async t => {
  for (const [args, expected] of [[['--mock'], fake], [apiArgs, { mode: 'api', model: apiArgs[1], origin: apiOrigin }]]) {
    const child = spawn(process.execPath, [join(import.meta.dirname, '..', 'server.mjs'), ...args],
      { env: apiEnv, stdio: ['ignore', 'pipe', 'pipe'] })
    t.after(() => { if (child.exitCode === null) child.kill() })
    const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
    const { value: url } = await lines.next()
    const { value: status } = await lines.next()
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
    assert.equal(status.includes(apiOrigin), expected.mode === 'api')
    assert.doesNotMatch(status, /tenant|test-only/)
    assert.deepEqual(await (await fetch(url + 'mode')).json(), expected)
    const done = once(child, 'exit')
    child.kill('SIGINT')
    assert.deepEqual(await done, [0, null])
  }
})

test('refuses foreign hosts, cross-origin posts, invalid JSON and oversized bodies', async t => {
  const { get, post, origin } = await start(t)
  const bad = request(origin + '/mode', { headers: { Host: 'invalid.example' } })
  bad.end()
  const [response] = await once(bad, 'response')
  response.resume()
  assert.equal(response.statusCode, 403)
  assert.equal((await get('/chat', { method: 'POST' })).status, 403)
  assert.equal((await post(turn(), { Origin: 'https://invalid.example' })).status, 403)
  assert.equal((await post(turn(), { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post('broken')).status, 400)
  assert.equal((await post(turn(''))).status, 400)
  assert.equal((await post('x'.repeat(65537))).status, 413)
})

test('serves only player assets and honors media byte requests', async t => {
  const root = await mkdtemp(join(tmpdir(), 'Yuki test '))
  t.after(() => rm(root, { recursive: true }))
  await mkdir(join(root, 'media'))
  await writeFile(join(root, 'index.html'), 'Preview')
  await writeFile(join(root, 'media', 'idle.webm'), '0123456789')
  await writeFile(join(root, 'media', 'extra.webm'), 'excluded')
  await writeFile(join(root, 'private.txt'), 'excluded')
  if (process.platform !== 'win32') {
    await symlink('../private.txt', join(root, 'media', 'rest.png'))
    await symlink('media', join(root, 'app'))
    await writeFile(join(root, 'media', 'yuki.js'), 'excluded')
  }
  const { get } = await start(t, fake, { root })
  assert.equal(await (await get('/?overlay=1')).text(), 'Preview')
  for (const path of ['/private.txt', '/server.mjs', '/media/extra.webm', '/media/rest.png', '/app/yuki.js', '/media/%2Fprivate.txt']) {
    assert.equal((await get(path)).status, 404)
  }
  const range = await get('/media/idle.webm', { headers: { Range: 'bytes=2-4' } })
  assert.equal(range.status, 206)
  assert.equal(range.headers.get('content-range'), 'bytes 2-4/10')
  assert.equal(await range.text(), '234')
  assert.equal((await get('/media/idle.webm', { headers: { Range: 'bytes=21-' } })).status, 416)
})

test('keeps credentials out of local requests, mode responses and errors', async t => {
  const token = apiEnv.LLM_API_KEY
  for (const args of [apiArgs, ['--local', 'demo:1']]) {
    let sent
    const config = options(args, apiEnv)
    const { post, get } = await start(t, config, { request: async (url, init) => {
      sent = { url, ...init }
      return new Response(token, { status: 401 })
    } })
    assert.doesNotMatch(await (await get('/mode')).text(), /tenant|test-only/)
    const result = await post()
    assert.equal(result.status, 502)
    assert.ok(!(await result.text()).includes(token))
    assert.equal(sent.redirect, 'error')
    const api = config.mode === 'api'
    assert.equal(sent.url, api ? apiEnv.LLM_API_URL : 'http://127.0.0.1:11434/v1/chat/completions')
    assert.equal(sent.headers.Authorization, api ? 'Bearer ' + token : undefined)
    assert.equal(sent.method, 'POST')
    assert.ok(!sent.body.includes(token))
    const body = JSON.parse(sent.body)
    assert.equal(body.model, args[1])
    assert.equal(body.stream, false)
    assert.equal(body.messages[0].role, 'system')
    assert.match(body.messages[0].content, /^Yuki/)
    assert.deepEqual(body.messages.slice(1), turn().messages)
  }
})

test('API destination stays fixed through an error, redirect and successful reply', async t => {
  const config = options(apiArgs, apiEnv)
  const answer = { text: 'Here you are.', gesture: 'fan', side: 'left' }
  const requests = []
  const { post } = await start(t, config, { request: async (url, init) => {
    requests.push([url, init.redirect])
    if (requests.length === 1) throw Error(apiEnv.LLM_API_KEY)
    if (requests.length === 2) return Response.redirect('https://other.invalid/', 307)
    return completion(JSON.stringify(answer))
  } })
  assert.equal((await post({ ...turn(), url: 'https://other.invalid/' })).status, 400)
  for (let i = 0; i < 2; i++) {
    const response = await post()
    assert.equal(response.status, 502)
    assert.doesNotMatch(await response.text(), /tenant|test-only|other\.invalid/)
  }
  assert.deepEqual(await (await post()).json(), answer)
  assert.deepEqual(requests, Array(3).fill([apiEnv.LLM_API_URL, 'error']))
})

test('mocked model handles bad responses and recovers for the next turn', async t => {
  const queue = [new Response('x'.repeat(65537)), Response.json({}), completion('One moment.')]
  const { post } = await start(t, options(['--local', 'demo']), { request: async () => queue.shift() })
  assert.equal((await post()).status, 502)
  assert.equal((await post()).status, 502)
  assert.equal((await (await post()).json()).text, 'One moment.')
})

test('only one turn can run, and closing the client aborts the model request', { timeout: 5000 }, async t => {
  const started = Promise.withResolvers()
  const stopped = Promise.withResolvers()
  const { post } = await start(t, options(['--local', 'demo']), {
    request: (_, { signal }) => new Promise((resolve, reject) => {
      started.resolve()
      signal.addEventListener('abort', () => { stopped.resolve(); reject(signal.reason) }, { once: true })
    })
  })
  const controller = new AbortController()
  const pending = post(turn(), {}, controller.signal)
  await started.promise
  assert.equal((await post()).status, 409)
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  await stopped.promise
})

test('times out slow models', { timeout: 5000 }, async t => {
  const { post } = await start(t, options(['--local', 'demo']), {
    timeout: 50,
    request: (_, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
  })
  assert.equal((await post()).status, 504)
})
