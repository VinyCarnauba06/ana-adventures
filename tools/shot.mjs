// Ferramenta de QA: abre uma cena em Chrome headless (WebGL por software), captura erros JS e tira screenshots.
// Uso: node tools/shot.mjs "?scene=recife" saida.png [esperaMs] [teclas "ArrowRight:1200,Space:200"]
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const [, , query = '', out = 'shot.png', waitMs = '2500', keys = ''] = process.argv
const port = 9300 + Math.floor(Math.random() * 500)
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', `--remote-debugging-port=${port}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist', `--user-data-dir=${process.env.TEMP}\\ana_prof_${port}_${Date.now()}`, '--window-size=1280,720', 'about:blank'
], { stdio: 'ignore' })

const sleep = ms => new Promise(r => setTimeout(r, ms))
let targets
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break } catch {}
  await sleep(250)
}
const page = targets.find(t => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise(r => (ws.onopen = r))
let id = 0
const pending = new Map()
const errors = []
ws.onmessage = m => {
  const d = JSON.parse(m.data)
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result); pending.delete(d.id) }
  if (d.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text))
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(d.params.type + ': ' + d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300))
}
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })

await send('Runtime.enable'); await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `http://127.0.0.1:8123/${query}` })
await sleep(Number(waitMs))

const keyMap = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Space: 32, KeyD: 68, KeyW: 87 }
for (const spec of keys.split(',').filter(Boolean)) {
  const [k, ms] = spec.split(':')
  const code = k === 'Space' ? 'Space' : k
  const base = { code, key: k === 'Space' ? ' ' : k, windowsVirtualKeyCode: keyMap[k] || 0 }
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base })
  await sleep(Number(ms || 200))
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
  await sleep(150)
}
if (keys) await sleep(400)

const shot = await send('Page.captureScreenshot', { format: 'png' })
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, Buffer.from(shot.data, 'base64'))
console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'nenhum')
ws.close(); chrome.kill()
process.exit(0)
