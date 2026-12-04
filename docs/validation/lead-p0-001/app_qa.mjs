// Real-application QA driver (scratch): node app_qa.mjs <baseUrl> <outDir> [width height mobile]
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const [base, outDir, W = '1440', H = '900', mobile = '0'] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const port = 9335 + Math.floor(Math.random() * 200), prof = `${process.env.TMPDIR ?? "/tmp"}/humanity-qa-profile-${Date.now()}`
mkdirSync(prof, { recursive: true })
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`,
  `--user-data-dir=${prof}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--no-first-run', '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page') } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pend = new Map(); const log = []; const net = { bytes: 0, requests: 0, byType: {} }
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(m.params.type)) log.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300))
  if (m.method === 'Runtime.exceptionThrown') log.push('exception: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300))
  if (m.method === 'Network.loadingFinished') { net.bytes += m.params.encodedDataLength; net.requests += 1 }
  if (m.method === 'Network.responseReceived') { const u = m.params.response.url; const ext = (u.split('?')[0].match(/\.(\w+)$/) || [, 'other'])[1]; net.byType[ext] = (net.byType[ext] || 0) + 1; if (m.params.response.status >= 400) log.push(`http ${m.params.response.status} ${u}`) }
})
const send = (method, params = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method, params })) })
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { evalError: r.result.exceptionDetails.exception?.description }; return r.result?.result?.value }
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.result.data, 'base64')) }
const key = async (code, keyName, vk, type) => send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: vk })
const hold = async (code, keyName, vk, ms) => { await key(code, keyName, vk, 'keyDown'); await sleep(ms); await key(code, keyName, vk, 'keyUp') }
const snap = () => ev('JSON.stringify(window.__WORLD_QA__?.snapshot?.())').then((s) => s ? JSON.parse(s) : null)
const qa = () => ev('JSON.stringify(Object.fromEntries(Object.entries(window.__WORLD_QA__||{}).filter(([k,v])=>typeof v!=="function")))').then((s) => JSON.parse(s || '{}'))
const report = { viewport: `${W}x${H}`, steps: [] }
const step = (name, data) => { report.steps.push({ name, ...data }); console.error('STEP', name, JSON.stringify(data).slice(0, 400)) }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable', {}); await send('Network.setCacheDisabled', { cacheDisabled: true })
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: mobile === '1' })
if (mobile === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
const t0 = Date.now()
await send('Page.navigate', { url: `${base}/?qa` })
for (let i = 0; i < 80; i++) { await sleep(250); if (await ev(`!!Array.from(document.querySelectorAll('button')).find(b=>/Enter the museum/.test(b.textContent))`)) break }
step('welcome', { ms: Date.now() - t0 })
await shot('00-welcome')
await ev(`Array.from(document.querySelectorAll('button')).find(b=>/Enter the museum/.test(b.textContent)).click()`)
let s = null
for (let i = 0; i < 240; i++) { await sleep(250); s = await snap(); if (s?.loading === 'ready' || s?.loading === 'error') break }
step('world-ready', { ms: Date.now() - t0, loading: s?.loading, error: s?.error, position: s?.position, year: s?.year, domain: s?.domain })
await sleep(2500)
const renderer = await ev(`(()=>{const c=document.querySelector('canvas');const g=c.getContext('webgl2');const d=g&&g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'?'})()`)
step('spawn', { snapshot: await snap(), metrics: await qa(), renderer })
await shot('01-third-person-spawn')

// 0. Tap-to-walk in open floor right after spawn (floor ~4 m ahead on the spine)
{
  const pre0 = await snap()
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: +W / 2, y: +H * 0.62, button: 'left', clickCount: 1 })
  await sleep(60)
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: +W / 2, y: +H * 0.62, button: 'left', clickCount: 1 })
  await sleep(300); const mid0 = await snap(); await sleep(5000); const end0 = await snap()
  step('tap-to-walk-open-floor', { from: pre0.position, routeActiveAfterTap: mid0.routeActive, locomotionDuring: mid0.locomotion, to: end0.position, travelled: Math.hypot(end0.position.x - pre0.position.x, end0.position.z - pre0.position.z).toFixed(2) })
}
// 1. Keyboard walk forward (into the museum, -Z) for 5 s; sample locomotion
const samples = []
await key('KeyW', 'w', 87, 'keyDown')
for (let i = 0; i < 10; i++) { await sleep(500); samples.push(await snap()) }
await shot('02-walking-forward')
await key('KeyW', 'w', 87, 'keyUp'); await sleep(900)
const afterW = await snap()
step('walk-forward', { start: s?.position, end: afterW?.position, speeds: samples.map((x) => x && +x.speed.toFixed(2)), locomotion: samples.map((x) => x?.locomotion), year: afterW?.year, domain: afterW?.domain, stoppedLocomotion: afterW?.locomotion })

// 2. Brisk walk east (+X): D to strafe right relative to camera (camera looks -Z) -> +X, crossing years
const before = await snap()
await key('ShiftLeft', 'Shift', 16, 'keyDown'); await key('KeyD', 'd', 68, 'keyDown')
const years = []
for (let i = 0; i < 14; i++) { await sleep(500); const x = await snap(); years.push([+x.position.x.toFixed(2), x.year, +x.speed.toFixed(2)]) }
await key('KeyD', 'd', 68, 'keyUp'); await key('ShiftLeft', 'Shift', 16, 'keyUp'); await sleep(800)
const afterD = await snap()
step('brisk-east-collision', { start: before.position, end: afterD.position, trace: years, standable: await ev(`window.__WORLD_QA__.canStand(${afterD.position.x},${afterD.position.z})`) })
await shot('03-east-wall')

// 3. Into a wall: walk forward (-Z) from inside a domain band for 4 s -> must stop at a wall / plinth
await hold('KeyW', 'w', 87, 4000); await sleep(500)
const wall = await snap()
step('wall-block', { position: wall.position, standable: await ev(`window.__WORLD_QA__.canStand(${wall.position.x},${wall.position.z})`), domain: wall.domain })

// 4. Cross-domain passage by route: to D2 (technology) through passage P1 (x=-10.8)
const routed = await ev(`window.__WORLD_QA__.routeTo(-10.8, -53.5)`)
let r; const route = []
for (let i = 0; i < 90; i++) { await sleep(500); r = await snap(); route.push([+r.position.x.toFixed(1), +r.position.z.toFixed(1), r.domain]); if (!r.routeActive && i > 2) break }
step('route-through-passage-P1', { requested: routed, end: r.position, domain: r.domain, year: r.year, trace: route.filter((_, i) => i % 3 === 0) })
await shot('04-after-passage')

// 5. Exhibit proximity + inspection: fusion-ignition at EXHIBIT_D3_2022
const map = await ev(`JSON.stringify((()=>{const w=window.__WORLD_QA__.world();return w})())`)
const routed2 = await ev(`window.__WORLD_QA__.routeTo(-14.4, -70.0)`)
for (let i = 0; i < 90; i++) { await sleep(500); r = await snap(); if (!r.routeActive && i > 2) break }
await sleep(600)
const near = await snap()
step('exhibit-proximity', { requested: routed2, position: near.position, nearbyId: near.nearbyId, domain: near.domain, year: near.year })
await shot('05-exhibit-prompt')
await hold('KeyE', 'e', 69, 80); await sleep(2200)
const insp = await snap(); const worldState = JSON.parse(await ev(`JSON.stringify(window.__WORLD_QA__.world())`))
step('inspection', { cameraMode: insp.cameraMode, paused: insp.paused, inspecting: worldState.inspecting, discovered: worldState.discoveredExhibits, card: await ev(`document.querySelector('.world-card h2')?.textContent ?? null`) })
await shot('06-inspection-eye-level')
await hold('Escape', 'Escape', 27, 60); await sleep(1500)
step('inspection-closed', { inspecting: JSON.parse(await ev(`JSON.stringify(window.__WORLD_QA__.world())`)).inspecting, cameraMode: (await snap()).cameraMode })

// 6. Legacy artifact via Antigravity notice: golden-eye at EXHIBIT_D2_2022
await ev(`window.__WORLD_QA__.routeTo(-14.4, -56.0)`)
for (let i = 0; i < 90; i++) { await sleep(500); r = await snap(); if (!r.routeActive && i > 2) break }
await sleep(600); const near2 = await snap()
await hold('KeyE', 'e', 69, 80); await sleep(2000)
step('legacy-exhibit', { nearbyId: near2.nearbyId, notice: await ev(`!!document.querySelector('[role="dialog"]')`), title: await ev(`document.querySelector('[role="dialog"] h2, [role="dialog"] h1')?.textContent ?? null`) })
await shot('07-legacy-artifact-notice')
await hold('Escape', 'Escape', 27, 60); await sleep(1200)

// 7. Click-to-walk: tap the floor ahead
const pre = await snap()
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: +W / 2, y: +H * 0.78, button: 'left', clickCount: 1 })
await sleep(60)
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: +W / 2, y: +H * 0.78, button: 'left', clickCount: 1 })
await sleep(400); const tapMid = await snap(); await sleep(3000); const tapEnd = await snap()
step('tap-to-walk', { from: pre.position, routeActiveAfterTap: tapMid.routeActive, to: tapEnd.position })

// 8. Performance window
await hold('KeyW', 'w', 87, 2500)
const fps = await ev(`new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r(n/((performance.now()-t0)/1000))};requestAnimationFrame(f)})`)
step('performance', { rafPerSecond: Math.round(fps), metrics: await qa(), network: net })
await shot('08-final')
report.console = log
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 1))
console.log(JSON.stringify({ console: log, network: net }, null, 1))
ws.close(); chrome.kill(); process.exit(0)
