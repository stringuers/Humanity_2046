import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { BrowserSession, sleep, startPreviewServer } from './cdp-harness.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = path.resolve(__dirname, '..')
const AUDIT_DIR = path.join(APP_DIR, 'audits', 'game-qa-698c4f5')
const SHOTS_DIR = path.join(AUDIT_DIR, 'screenshots')
const PORT = 5176
const BASE_URL = `http://127.0.0.1:${PORT}/`

let server
let browser

async function holdKey(page, key, code, holdMs = 550) {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code })
  await sleep(holdMs)
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code })
  await sleep(120)
}

async function dragCanvas(page, startX, startY, endX, endY, steps = 12) {
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: startX, y: startY, button: 'left', clickCount: 1 })
  for (let i = 1; i <= steps; i += 1) {
    const x = startX + ((endX - startX) * i) / steps
    const y = startY + ((endY - startY) * i) / steps
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 })
    await sleep(25)
  }
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: endX, y: endY, button: 'left', clickCount: 1 })
  await sleep(250)
}

async function captureCanvasHash(page) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
  // Simple deterministic byte-sample digest of viewport PNG to detect actual visual motion
  const buf = Buffer.from(data, 'base64')
  let sum = 0
  for (let i = 0; i < buf.length; i += 64) sum = (sum * 31 + buf[i]) >>> 0
  return { bytes: buf.length, digest: sum }
}

before(async () => {
  fs.mkdirSync(SHOTS_DIR, { recursive: true })
  server = await startPreviewServer(APP_DIR, PORT)
  browser = await BrowserSession.launch()
})

after(async () => {
  await browser?.close()
  await server?.close()
})

describe('Suite G1 — Human Avatar & Real-Time Movement Playtesting', () => {
  test('G1.1 [P0 — Avatar]: Scene exposes an animated human avatar and responds to WASD / Arrow walking input', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(500)

      // Check for any player/avatar telemetry, rigged avatar GLB/asset requests, or movement controls
      const modelUrls = page.getRequests().filter((r) => r.url.includes('/models/')).map((r) => r.url)
      const hasAvatarAsset = modelUrls.some((u) => /avatar|character|human|player/i.test(u))
      const hasPlayerHook = await page.evaluate(() => Boolean(window.__PLAYER__ || window.__AVATAR__ || document.querySelector('[data-avatar],[data-player]')))

      // Dispatch sustained WASD + Arrow keys and measure whether room/year/position state changes
      const stateBefore = await page.evaluate(() => ({
        room: document.querySelector('.room-intro h1')?.textContent,
        persisted: localStorage.getItem('memory-of-tomorrow-v1'),
      }))
      await holdKey(page, 'w', 'KeyW', 600)
      await holdKey(page, 'ArrowUp', 'ArrowUp', 600)
      await holdKey(page, 'd', 'KeyD', 400)
      await holdKey(page, 'a', 'KeyA', 400)
      const stateAfter = await page.evaluate(() => ({
        room: document.querySelector('.room-intro h1')?.textContent,
        persisted: localStorage.getItem('memory-of-tomorrow-v1'),
      }))

      // Verify whether any keyboard walking controller is registered in app bundle/runtime
      const hasWalkingControls = hasAvatarAsset || hasPlayerHook || stateBefore.room !== stateAfter.room
      assert.equal(
        hasWalkingControls,
        true,
        `No animated human avatar or WASD/Arrow walking controller detected (avatarAsset=${hasAvatarAsset}, playerHook=${hasPlayerHook}, roomUnchanged=${stateBefore.room === stateAfter.room}). Current build is click-to-explore OrbitControls camera-only.`,
      )
    } finally {
      await page.close()
    }
  })

  test('G1.2 [P1 — Mobile Controls]: Mobile viewport provides touch joystick or directional movement controls', async () => {
    const page = await browser.newPage({ width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Mobile Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(400)
      const hasTouchJoystick = await page.evaluate(() =>
        Boolean(document.querySelector('[data-joystick], .joystick, [aria-label*="move" i], [aria-label*="walk" i]')),
      )
      assert.equal(hasTouchJoystick, true, 'No mobile touch joystick or directional walking controls found in 390x844 viewport')
    } finally {
      await page.close()
    }
  })
})

describe('Suite G2 — Collision & Camera Navigation Testing', () => {
  test('G2.1 [PASS-Baseline]: Mouse drag rotates OrbitControls camera visually without crashing or changing room', async () => {
    const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(400)

      const before = await captureCanvasHash(page)
      const roomBefore = await page.evaluate(() => document.querySelector('.room-intro h1')?.textContent)
      await dragCanvas(page, 720, 420, 420, 420, 14)
      await sleep(300)
      const after = await captureCanvasHash(page)
      const roomAfter = await page.evaluate(() => document.querySelector('.room-intro h1')?.textContent)

      assert.notEqual(before.digest, after.digest, 'Mouse drag on canvas must rotate the 3D view')
      assert.equal(roomBefore, roomAfter, 'Rotating camera orientation must not change current room or year')
      assert.equal(page.pageErrors.length, 0, `Page errors during orbit drag: ${page.pageErrors.join('; ')}`)
    } finally {
      await page.close()
    }
  })

  test('G2.2 [P1 — Collision / Camera Path]: Cross-room Hall -> Gallery transition routes through doorway instead of clipping drum wall', async () => {
    // Geometric verification of actual runtime camera interpolation path in rooms.ts & MuseumScene.tsx:
    // Central Hall camera [0, 3.6, 11.8] -> Archive 01 camera [20.2, 2.8, 0] (linear GSAP tween).
    // At t = 0.5, camera is at [10.1, 3.2, 5.9] (radius 11.7m, angle 30.3°), while Hall drum wall is at r ~13m
    // and Archive 01 doorway is at angle 0°. At t = 0.65, camera is at [13.13, 3.08, 4.13] (radius 13.76m, angle 17.5°),
    // which intersects the solid drum wall between the 0° and 55° portals!
    const sceneSrc = fs.readFileSync(path.join(APP_DIR, 'src/museum/MuseumScene.tsx'), 'utf8')
    const hasWaypointOrCollision = /PORTAL_|waypoint|collider|raycast.*wall|collision/i.test(sceneSrc)
    assert.equal(
      hasWaypointOrCollision,
      true,
      'MuseumScene CameraDirector uses direct linear gsap.to(camera.position) between room anchors with no doorway waypoints or wall collision avoidance (passes through drum wall at ~17.5 deg on Hall->Archive 01 tween)',
    )
  })
})

describe('Suite G3 — Chronological Testing (2006–2046)', () => {
  test('G3.1 [P1 — Chronology Start & 41 Markers]: Chronological journey exposes 2006 start and all 41 selectable annual markers', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickSelector('.integrity-pill')
      await page.waitFor(() => Boolean(document.querySelector('.timeline-list')), { label: 'Timeline modal' })

      const years = await page.evaluate(() =>
        [...document.querySelectorAll('.timeline-event > span')].map((el) => Number(el.textContent?.trim())),
      )
      assert.equal(years[0], 2006, `First timeline marker must be 2006, got ${years[0]}`)
      assert.equal(years[years.length - 1], 2046, `Final timeline marker must be 2046, got ${years[years.length - 1]}`)
      assert.equal(years.length, 41, `Expected 41 annual markers (2006–2046 inclusive), found ${years.length}: [${years.join(', ')}]`)
    } finally {
      await page.close()
    }
  })

  test('G3.2 [PASS-Baseline]: Rotating camera orientation in Collection Walk does not alter selected exhibit or year', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickButtonByText('Enter the Collection Walk')
      await sleep(1600)
      await page.clickButtonByText('The Personal Interface')
      await page.waitFor(() => document.querySelector('#artifact-title')?.textContent === 'The Personal Interface', { label: '2007 open' })

      await dragCanvas(page, 400, 420, 620, 380, 10)
      const metaAfterDrag = await page.evaluate(() => ({
        title: document.querySelector('#artifact-title')?.textContent,
        year: document.querySelector('.artifact-notice__meta span')?.textContent,
      }))
      assert.equal(metaAfterDrag.title, 'The Personal Interface')
      assert.equal(metaAfterDrag.year, '2007')
    } finally {
      await page.close()
    }
  })

  test('G3.3 [PASS-Baseline]: Documented-to-future transition visibly separates 2007–2022 documented exhibits from 2035 speculative future', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickSelector('button[aria-label="Collection"]')
      await page.waitFor(() => Boolean(document.querySelector('.collection-list')), { label: 'Collection modal' })

      // Navigate to 2022 (documented) then Next -> 2035 (speculative)
      await page.clickButtonByText('A Golden Eye on Deep Time')
      await page.waitFor(() => document.querySelector('#artifact-title')?.textContent === 'A Golden Eye on Deep Time', { label: '2022 open' })
      assert.equal(await page.evaluate(() => Boolean(document.querySelector('.fiction-label'))), false)

      await page.clickButtonByText('Next')
      await page.waitFor(() => document.querySelector('#artifact-title')?.textContent === 'The Ocean Commons', { label: '2035 open' })
      const fictionText = await page.evaluate(() => document.querySelector('.fiction-label')?.textContent || '')
      assert.match(fictionText, /speculative fiction/i)
    } finally {
      await page.close()
    }
  })
})

describe('Suite G4 — 9 Creative Interaction Effects Audit', () => {
  const EFFECTS = [
    { id: 1, name: 'Liquid cursor reveal', pattern: /liquid[-_ ]?cursor|cursor[-_ ]?reveal/i },
    { id: 2, name: '3D page flythrough', pattern: /flythrough|page[-_ ]?flythrough/i },
    { id: 3, name: 'Object click momentum', pattern: /click[-_ ]?momentum|angularVelocity|spinMomentum/i },
    { id: 4, name: 'Particle disintegration', pattern: /disintegrat/i },
    { id: 5, name: 'Genie scroll', pattern: /genie[-_ ]?scroll/i },
    { id: 6, name: '3D product flip', pattern: /product[-_ ]?flip|rotateY\(180deg\)/i },
    { id: 7, name: 'Hyperspace tunnel', pattern: /hyperspace|warp[-_ ]?tunnel/i },
    { id: 8, name: 'Clip-path reveal', pattern: /clip-path/i },
    { id: 9, name: 'Cylinder carousel', pattern: /cylinder[-_ ]?carousel/i },
  ]

  test('G4.1 [P1 — Creative Effects]: All 9 requested creative interaction effects are functionally implemented', async () => {
    const srcDir = path.join(APP_DIR, 'src')
    const files = []
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(ts|tsx|css)$/.test(entry.name)) files.push(full)
      }
    }
    walk(srcDir)
    const corpus = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')

    const missing = []
    for (const effect of EFFECTS) {
      if (!effect.pattern.test(corpus)) missing.push(`${effect.id}. ${effect.name}`)
    }
    assert.equal(
      missing.length,
      0,
      `${missing.length}/9 creative interaction effects are NOT implemented in integration commit 698c4f5: ${missing.join(', ')}`,
    )
  })
})

describe('Suite G5 — Accessibility & Input Isolation', () => {
  test('G5.1 [PASS-Baseline]: Typing WASD / Arrow keys while modal or ArtifactNotice is open does not move room or crash', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickSelector('button[aria-label="Collection"]')
      await page.waitFor(() => Boolean(document.querySelector('.collection-list')), { label: 'Collection open' })

      for (const [k, c] of [['w', 'KeyW'], ['a', 'KeyA'], ['s', 'KeyS'], ['d', 'KeyD'], ['e', 'KeyE']]) {
        await page.pressKey(k, c)
      }
      const stillOpen = await page.evaluate(() => Boolean(document.querySelector('.collection-list')))
      const room = await page.evaluate(() => document.querySelector('.room-intro h1')?.textContent)
      assert.equal(stillOpen, true, 'Collection dialog must remain open while pressing WASD/E')
      assert.equal(room, 'The Central Hall', 'Typing WASD/E inside a dialog must not move the player to another room')
      assert.equal(page.pageErrors.length, 0)
    } finally {
      await page.close()
    }
  })
})
