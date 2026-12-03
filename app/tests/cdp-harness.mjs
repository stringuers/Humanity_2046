import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const CHROME_CANDIDATES = [
  process.env.QA_CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)

export function findBrowserBinary() {
  for (const candidate of CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate
  }
  throw new Error(`No Chrome/Chromium binary found. Checked: ${CHROME_CANDIDATES.join(', ')}`)
}

export async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {
      // retry
    }
    await sleep(150)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

export async function startPreviewServer(appDir, port = 5176) {
  const viteBin = path.join(appDir, 'node_modules', 'vite', 'bin', 'vite.js')
  const proc = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { cwd: appDir, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let stderr = ''
  proc.stderr.on('data', (chunk) => { stderr += chunk.toString() })
  const url = `http://127.0.0.1:${port}/`
  try {
    await waitForHttp(url, 15000)
  } catch (err) {
    proc.kill('SIGKILL')
    throw new Error(`Preview server failed to start on ${url}: ${err.message}\n${stderr}`)
  }
  return {
    url,
    port,
    async close() {
      proc.stdout?.destroy()
      proc.stderr?.destroy()
      proc.kill('SIGTERM')
      await sleep(200)
      if (proc.exitCode === null) proc.kill('SIGKILL')
    },
  }
}

class CDPConnection {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.nextId = 1
    this.pending = new Map()
    this.listeners = new Map()
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl)
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', (err) => reject(new Error(`CDP WS error: ${err.message ?? err}`)), { once: true })
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id) {
        const entry = this.pending.get(msg.id)
        if (!entry) return
        this.pending.delete(msg.id)
        if (msg.error) entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`))
        else entry.resolve(msg.result)
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method)
        if (handlers) {
          for (const fn of handlers) fn(msg.params, msg.sessionId)
        }
      }
    })
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set())
    this.listeners.get(method).add(fn)
    return () => this.listeners.get(method)?.delete(fn)
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method })
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
      this.ws.send(JSON.stringify(payload))
    })
  }

  close() {
    try {
      this.ws?.close()
    } catch {
      // ignore
    }
  }
}

export class BrowserSession {
  constructor({ chromeBin, port, userDataDir, proc, cdp, versionInfo }) {
    this.chromeBin = chromeBin
    this.port = port
    this.userDataDir = userDataDir
    this.proc = proc
    this.cdp = cdp
    this.versionInfo = versionInfo
  }

  static async launch({ chromeBin = findBrowserBinary(), headless = 'new', extraArgs = [] } = {}) {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'humanity-qa-chrome-'))
    const debugPort = 9222 + Math.floor(Math.random() * 500)
    const args = [
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-extensions',
      '--disable-component-update',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-unsafe-swiftshader',
      '--window-size=1440,900',
      ...(headless ? [`--headless=${headless}`] : []),
      ...extraArgs,
      'about:blank',
    ]

    const proc = spawn(chromeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stderr = ''
    proc.stderr.on('data', (d) => { stderr += d.toString() })

    const versionUrl = `http://127.0.0.1:${debugPort}/json/version`
    await waitForHttp(versionUrl, 15000).catch((err) => {
      proc.kill('SIGKILL')
      throw new Error(`Browser failed to expose CDP on ${debugPort}: ${err.message}\n${stderr}`)
    })
    const versionInfo = await (await fetch(versionUrl)).json()
    const cdp = new CDPConnection(versionInfo.webSocketDebuggerUrl)
    await cdp.connect()

    return new BrowserSession({ chromeBin, port: debugPort, userDataDir, proc, cdp, versionInfo })
  }

  async newPage({ width = 1440, height = 900, deviceScaleFactor = 1, mobile = false, reducedMotion = false } = {}) {
    const { targetId } = await this.cdp.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await this.cdp.send('Target.attachToTarget', { targetId, flatten: true })
    const page = new CDPPage(this.cdp, targetId, sessionId)
    await page.init({ width, height, deviceScaleFactor, mobile, reducedMotion })
    return page
  }

  async close() {
    this.cdp.close()
    this.proc.stdout?.destroy()
    this.proc.stderr?.destroy()
    this.proc.kill('SIGTERM')
    await sleep(250)
    if (this.proc.exitCode === null) this.proc.kill('SIGKILL')
    try {
      fs.rmSync(this.userDataDir, { recursive: true, force: true })
    } catch {
      // ignore cleanup error
    }
  }
}

export class CDPPage {
  constructor(cdp, targetId, sessionId) {
    this.cdp = cdp
    this.targetId = targetId
    this.sessionId = sessionId
    this.consoleErrors = []
    this.consoleWarnings = []
    this.pageErrors = []
    this.requests = new Map()
    this.unsubscribers = []
    this.blockedPatterns = []
  }

  send(method, params = {}) {
    return this.cdp.send(method, params, this.sessionId)
  }

  on(method, handler) {
    const unsub = this.cdp.on(method, (params, sid) => {
      if (sid === this.sessionId) handler(params)
    })
    this.unsubscribers.push(unsub)
    return unsub
  }

  async init({ width, height, deviceScaleFactor, mobile, reducedMotion }) {
    await this.send('Page.enable')
    await this.send('Runtime.enable')
    await this.send('Network.enable')
    await this.send('DOM.enable')
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile,
    })
    if (mobile) {
      await this.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    }
    if (reducedMotion) {
      await this.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      })
    }

    this.on('Runtime.consoleAPICalled', (params) => {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ')
      if (params.type === 'error') this.consoleErrors.push(text)
      if (params.type === 'warning') this.consoleWarnings.push(text)
    })
    this.on('Runtime.exceptionThrown', (params) => {
      const detail = params.exceptionDetails
      const text = detail?.exception?.description || detail?.text || 'Uncaught exception'
      this.pageErrors.push(text)
    })
    this.on('Network.requestWillBeSent', (params) => {
      this.requests.set(params.requestId, {
        requestId: params.requestId,
        url: params.request.url,
        method: params.request.method,
        type: params.type,
        startTime: params.timestamp,
        status: null,
        encodedDataLength: 0,
        decodedBodyLength: 0,
        fromDiskCache: false,
        fromServiceWorker: false,
        failed: false,
        errorText: null,
      })
    })
    this.on('Network.responseReceived', (params) => {
      const rec = this.requests.get(params.requestId)
      if (!rec) return
      rec.status = params.response.status
      rec.mimeType = params.response.mimeType
      rec.fromDiskCache = Boolean(params.response.fromDiskCache)
      rec.fromServiceWorker = Boolean(params.response.fromServiceWorker)
      rec.encodedDataLength = params.response.encodedDataLength || rec.encodedDataLength
      rec.type = params.type || rec.type
    })
    this.on('Network.loadingFinished', (params) => {
      const rec = this.requests.get(params.requestId)
      if (!rec) return
      rec.encodedDataLength = params.encodedDataLength ?? rec.encodedDataLength
      rec.endTime = params.timestamp
    })
    this.on('Network.loadingFailed', (params) => {
      const rec = this.requests.get(params.requestId)
      if (!rec) return
      rec.failed = true
      rec.errorText = params.errorText
    })
  }

  async addInitScript(source) {
    await this.send('Page.addScriptToEvaluateOnNewDocument', { source })
  }

  async blockUrlSubstring(substring, statusCode = 404) {
    this.blockedPatterns.push({ substring, statusCode })
    await this.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
    this.on('Fetch.requestPaused', async (params) => {
      const match = this.blockedPatterns.find((p) => params.request.url.includes(p.substring))
      try {
        if (match) {
          await this.send('Fetch.fulfillRequest', {
            requestId: params.requestId,
            responseCode: match.statusCode,
            responseHeaders: [{ name: 'Content-Type', value: 'text/plain' }],
            body: Buffer.from('Blocked by QA test').toString('base64'),
          })
        } else {
          await this.send('Fetch.continueRequest', { requestId: params.requestId })
        }
      } catch {
        // request may already be closed
      }
    })
  }

  async clearCacheAndStorage(origin) {
    await this.send('Network.clearBrowserCache')
    await this.send('Network.clearBrowserCookies')
    if (origin) {
      try {
        await this.send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' })
      } catch {
        // ignore if unsupported
      }
    }
  }

  resetLogs() {
    this.consoleErrors = []
    this.consoleWarnings = []
    this.pageErrors = []
    this.requests.clear()
  }

  getRequests() {
    return [...this.requests.values()]
  }

  async goto(url, { waitUntil = 'load', timeoutMs = 20000 } = {}) {
    const loadPromise = new Promise((resolve) => {
      const unsub = this.on('Page.loadEventFired', () => {
        unsub()
        resolve()
      })
    })
    await this.send('Page.navigate', { url })
    if (waitUntil === 'load') {
      await Promise.race([
        loadPromise,
        sleep(timeoutMs).then(() => { throw new Error(`Timeout waiting for load of ${url}`) }),
      ])
    }
    await sleep(300)
  }

  async evaluate(fnOrExpr, ...args) {
    const expression = typeof fnOrExpr === 'function'
      ? `(${fnOrExpr.toString()})(${args.map((a) => JSON.stringify(a)).join(',')})`
      : fnOrExpr
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description || res.exceptionDetails.text
      throw new Error(`Page evaluate failed: ${msg}`)
    }
    return res.result?.value
  }

  async waitFor(fn, { timeoutMs = 15000, intervalMs = 120, label = 'condition' } = {}) {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      const value = await this.evaluate(fn)
      if (value) return value
      await sleep(intervalMs)
    }
    throw new Error(`Timed out waiting for ${label} after ${timeoutMs}ms`)
  }

  async clickSelector(selector) {
    const ok = await this.evaluate((sel) => {
      const el = document.querySelector(sel)
      if (!el) return false
      el.click()
      return true
    }, selector)
    if (!ok) throw new Error(`Element not found for click: ${selector}`)
    await sleep(200)
  }

  async clickButtonByText(text) {
    const ok = await this.evaluate((target) => {
      const buttons = [...document.querySelectorAll('button')]
      const match = buttons.find((b) => (b.textContent || '').trim().toLowerCase().includes(target.toLowerCase()) && !b.disabled)
      if (!match) return false
      match.click()
      return true
    }, text)
    if (!ok) throw new Error(`Enabled button containing "${text}" not found`)
    await sleep(250)
  }

  async pressKey(key, code = key) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code })
    await sleep(150)
  }

  async screenshot(filePath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' })
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'))
    return filePath
  }

  async close() {
    for (const unsub of this.unsubscribers) unsub()
    try {
      await this.cdp.send('Target.closeTarget', { targetId: this.targetId })
    } catch {
      // ignore
    }
  }
}
