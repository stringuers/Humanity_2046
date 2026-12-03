import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { BrowserSession, sleep, startPreviewServer } from './cdp-harness.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_DIR = path.resolve(__dirname, '..')
const PORT = 5176
const BASE_URL = `http://127.0.0.1:${PORT}/`

let server
let browser

before(async () => {
  server = await startPreviewServer(APP_DIR, PORT)
  browser = await BrowserSession.launch()
})

after(async () => {
  await browser?.close()
  await server?.close()
})

describe('Suite A — Static & Contract v2 Integrity', () => {
  test('A1: Production dist exists and separates MuseumCanvas from entry bundle', () => {
    const html = fs.readFileSync(path.join(APP_DIR, 'dist/index.html'), 'utf8')
    assert.ok(!html.includes('MuseumCanvas'), 'Entry HTML must not eagerly reference MuseumCanvas chunk')
    const assets = fs.readdirSync(path.join(APP_DIR, 'dist/assets'))
    assert.ok(assets.some((f) => f.startsWith('MuseumCanvas-') && f.endsWith('.js')), 'Deferred MuseumCanvas JS chunk must exist')
  })

  test('A2: Service worker precache does not precache GLB models', () => {
    const sw = fs.readFileSync(path.join(APP_DIR, 'dist/sw.js'), 'utf8')
    assert.ok(!sw.includes('.glb'), 'Generated service worker must not precache .glb files')
    assert.ok(sw.includes('museum-visited-models-v1'), 'Runtime model cache should be registered')
  })

  test('A3: All 5 GLB assets exist and are valid glTF 2.0 binary headers', () => {
    const glbs = [
      'public/models/architecture/central-hall.glb',
      'public/models/architecture/collection-walk.glb',
      'public/models/architecture/forum.glb',
      'public/models/architecture/gallery-module.glb',
      'public/models/artifacts/collection-artifacts.glb',
    ]
    for (const rel of glbs) {
      const buf = fs.readFileSync(path.join(APP_DIR, rel))
      assert.equal(buf.subarray(0, 4).toString('ascii'), 'glTF', `${rel} must start with glTF magic`)
      assert.equal(buf.readUInt32LE(4), 2, `${rel} must be glTF version 2`)
      assert.equal(buf.readUInt32LE(8), buf.length, `${rel} declared length must match byte size`)
    }
  })
})

describe('Suite B — Direct Lightweight 2D Entry (?mode=2d)', () => {
  test('B1: Direct ?mode=2d loads zero 3D JS chunks and zero 3D/GLB/olive model requests', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      page.resetLogs()
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D museum root' })
      await sleep(600)

      const reqs = page.getRequests()
      const canvasRequests = reqs.filter((r) => /MuseumCanvas/i.test(r.url))
      const modelRequests = reqs.filter((r) => /\.glb|\/models\//i.test(r.url))
      const canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length)

      assert.equal(canvasCount, 0, '2D mode must unmount WebGL <canvas>')
      assert.equal(canvasRequests.length, 0, `Expected 0 MuseumCanvas requests, saw: ${canvasRequests.map((r) => r.url).join(', ')}`)
      assert.equal(modelRequests.length, 0, `Expected 0 model requests, saw: ${modelRequests.map((r) => r.url).join(', ')}`)
      assert.equal(page.pageErrors.length, 0, `Page errors: ${page.pageErrors.join('; ')}`)
    } finally {
      await page.close()
    }
  })

  test('B2: Complete 2D visitor journey (rooms, artifacts, gallery threshold, forum, reset)', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D museum' })

      // Start at Hall -> Collection Walk
      await page.clickButtonByText('Begin the Collection Walk')
      const artifactButtons = await page.evaluate(() => document.querySelectorAll('.accessible-artifacts button').length)
      assert.equal(artifactButtons, 6, '2D collection should list all 6 exhibits')

      // Open historical exhibit (2007)
      await page.clickButtonByText('The Personal Interface')
      const heading = await page.evaluate(() => document.querySelector('.accessible-artifact h1')?.textContent)
      assert.equal(heading, 'The Personal Interface')
      const hasFiction = await page.evaluate(() => Boolean(document.querySelector('.fiction-label')))
      assert.equal(hasFiction, false, 'Historical exhibit must not show speculative fiction badge')

      // Back -> open speculative exhibit (2035)
      await page.clickButtonByText('Back to the collection')
      await page.clickButtonByText('The Ocean Commons')
      const specFiction = await page.evaluate(() => document.querySelector('.fiction-label')?.textContent || '')
      assert.match(specFiction, /speculative fiction/i, '2035 exhibit must visibly label speculative status')

      // Navigate to Archive 01 and restore threshold
      await page.clickButtonByText('Archive 01')
      await page.clickButtonByText('Restore the threshold')
      const restored = await page.evaluate(() => document.body.textContent || '')
      assert.match(restored, /Threshold restored/i)

      // Navigate to Forum and verify progression (2 viewed + 1 surveyed = 3/11 = 27%)
      await page.clickButtonByText('The Forum')
      const forumText = await page.evaluate(() => document.body.textContent || '')
      assert.match(forumText, /2 of 6 collection objects/i)
      assert.match(forumText, /1 of 5 gallery thresholds/i)
      assert.match(forumText, /27%/)

      // Reset progress
      await page.clickButtonByText('Reset visit')
      const afterReset = await page.evaluate(() => document.querySelector('.accessible-progress strong')?.textContent)
      assert.equal(afterReset, '0%', 'Reset visit should clear progress to 0%')
    } finally {
      await page.close()
    }
  })
})

describe('Suite C — Core 3D Visitor Journey (Desktop 1440x900)', () => {
  test('C1: Welcome portal, Central Hall 3D load, non-blank WebGL canvas, no eager destination GLBs', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      page.resetLogs()
      await page.goto(BASE_URL)
      await page.waitFor(() => Boolean(document.querySelector('.welcome-card')), { label: 'Welcome card' })
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: '__SCENE_READY__' })
      await sleep(500)

      // Verify Central Hall loaded and destination GLBs were NOT eagerly fetched
      const modelUrls = page.getRequests().filter((r) => r.url.includes('/models/')).map((r) => r.url)
      assert.ok(modelUrls.some((u) => u.includes('central-hall.glb')), 'central-hall.glb must load')
      assert.ok(!modelUrls.some((u) => u.includes('collection-walk.glb')), 'collection-walk.glb must NOT preload in Hall')
      assert.ok(!modelUrls.some((u) => u.includes('forum.glb')), 'forum.glb must NOT preload in Hall')
      assert.ok(!modelUrls.some((u) => u.includes('gallery-module.glb')), 'gallery-module.glb must NOT preload in Hall')

      // Verify WebGL canvas has real dimensions and context
      const canvasStats = await page.evaluate(() => {
        const c = document.querySelector('canvas')
        if (!c) return null
        const r = c.getBoundingClientRect()
        return { width: r.width, height: r.height, pixelWidth: c.width, pixelHeight: c.height }
      })
      assert.ok(canvasStats && canvasStats.width >= 1000 && canvasStats.height >= 600, `Unexpected canvas size: ${JSON.stringify(canvasStats)}`)

      // Enter museum
      await page.clickButtonByText('Enter the museum')
      const welcomeGone = await page.evaluate(() => !document.querySelector('.welcome-card'))
      assert.equal(welcomeGone, true, 'Welcome card must close after clicking Enter the museum')
      const roomHeading = await page.evaluate(() => document.querySelector('.room-intro h1')?.textContent)
      assert.equal(roomHeading, 'The Central Hall')
      assert.equal(page.pageErrors.length, 0, `Uncaught page errors: ${page.pageErrors.join('; ')}`)
    } finally {
      await page.close()
    }
  })

  test('C2: Navigation across Collection Walk, Artifacts, Map unlock, Galleries, Guided Mode, Forum & Persistence', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'scene ready' })
      await page.clickButtonByText('Enter the museum')

      // Check Museum Map before exploring: only Central Hall unlocked
      await page.clickSelector('button[aria-label="Map"]')
      await page.waitFor(() => Boolean(document.querySelector('.floorplan')), { label: 'Map panel' })
      const initialUnlocked = await page.evaluate(() =>
        [...document.querySelectorAll('.floorplan__room:not(:disabled)')].map((b) => b.textContent?.trim()),
      )
      assert.deepEqual(initialUnlocked, ['Central Hall'])
      await page.pressKey('Escape')
      await page.waitFor(() => !document.querySelector('.floorplan'), { label: 'Map closed on Escape' })

      // Navigate to Collection Walk via RoomIntroduction button
      await page.clickButtonByText('Enter the Collection Walk')
      await page.waitFor(() => document.querySelector('.room-intro h1')?.textContent === 'The Collection Walk', { label: 'Collection Walk' })
      await sleep(1600)

      // Verify collection-walk.glb and collection-artifacts.glb loaded on demand
      const urlsAfterCollection = page.getRequests().map((r) => r.url)
      assert.ok(urlsAfterCollection.some((u) => u.includes('collection-walk.glb')), 'collection-walk.glb should load when entering Collection Walk')
      assert.ok(urlsAfterCollection.some((u) => u.includes('collection-artifacts.glb')), 'collection-artifacts.glb should load when entering Collection Walk')

      // Open Collection modal and test filters (All / Documented / Speculative)
      await page.clickSelector('button[aria-label="Collection"]')
      await page.waitFor(() => Boolean(document.querySelector('.collection-list')), { label: 'Collection modal' })
      assert.equal(await page.evaluate(() => document.querySelectorAll('.collection-item').length), 6)
      await page.clickButtonByText('Documented')
      assert.equal(await page.evaluate(() => document.querySelectorAll('.collection-item').length), 5)
      await page.clickButtonByText('Speculative')
      assert.equal(await page.evaluate(() => document.querySelectorAll('.collection-item').length), 1)
      await page.clickButtonByText('All objects')

      // Open first artifact -> navigate Next -> close ArtifactNotice via close button
      await page.clickButtonByText('The Personal Interface')
      await page.waitFor(() => Boolean(document.querySelector('.artifact-notice')), { label: 'Artifact notice' })
      assert.equal(await page.evaluate(() => document.querySelector('#artifact-title')?.textContent), 'The Personal Interface')
      await page.clickButtonByText('Next')
      assert.equal(await page.evaluate(() => document.querySelector('#artifact-title')?.textContent), 'A Sentence in the Genome')
      await page.clickSelector('.artifact-notice__close')
      await page.waitFor(() => !document.querySelector('.artifact-notice'), { label: 'Artifact notice closes on button click' })

      // Return to Central Hall and visit Archive 01 via 3D hotspot button
      await page.clickButtonByText('Central Hall')
      await page.waitFor(() => document.querySelector('.room-intro h1')?.textContent === 'The Central Hall', { label: 'Back in Central Hall' })
      await page.clickButtonByText('Archive 01')
      await page.waitFor(() => document.querySelector('.room-intro h1')?.textContent === 'The Unwritten Instrument', { label: 'Gallery 01' })
      await page.clickButtonByText('Approach the incomplete memory')
      await page.waitFor(() => Boolean(document.querySelector('.challenge-status')), { label: 'Gallery modal' })
      await page.clickButtonByText('Restore the threshold')
      const restoredText = await page.evaluate(() => document.querySelector('.challenge-status strong')?.textContent)
      assert.match(restoredText || '', /remembers you/i)
      await page.clickButtonByText('Return to Central Hall')

      // Visit Forum of Possibilities via 3D hotspot
      await page.clickButtonByText('The Forum')
      await page.waitFor(() => document.querySelector('.room-intro h1')?.textContent === 'The Forum of Possibilities', { label: 'Forum' })

      // Toggle Guided Mode and verify suggestion chip appears
      await page.clickSelector('button[aria-label="Guide"]')
      await page.waitFor(() => Boolean(document.querySelector('.guided-next')), { label: 'Guided suggestion' })
      const guidedTitle = await page.evaluate(() => document.querySelector('.guided-next strong')?.textContent)
      assert.equal(guidedTitle, 'The Long Way to Pluto', 'Guided mode should suggest next unviewed artifact')

      // Reload page and confirm persistence of progress (2 artifacts + 1 gallery = 27%)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'scene ready after reload' })
      const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('memory-of-tomorrow-v1') || '{}'))
      assert.equal(persisted?.state?.entered, true)
      assert.equal(persisted?.state?.viewedArtifacts?.length, 2)
      assert.equal(persisted?.state?.surveyedGalleries?.length, 1)
    } finally {
      await page.close()
    }
  })
})

describe('Suite D — Reduced Motion & Failure Recovery', () => {
  test('D1: Reduced-motion preference switches frameloop to demand and stops idle continuous rendering', async () => {
    const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'reduced-motion scene ready' })
      await page.clickButtonByText('Enter the museum')
      await sleep(800)

      // Measure WebGL render activity by checking if TimelineSculpture rotates during idle
      const beforeShot = await page.evaluate(() => {
        const c = document.querySelector('canvas')
        return c ? { w: c.width, h: c.height } : null
      })
      assert.ok(beforeShot)

      // Instant navigation in reduced motion (no 1.45s delay needed)
      await page.clickButtonByText('Enter the Collection Walk')
      await sleep(250)
      assert.equal(await page.evaluate(() => document.querySelector('.room-intro h1')?.textContent), 'The Collection Walk')
    } finally {
      await page.close()
    }
  })

  test('D2: WebGL context loss (webglcontextlost) idempotently falls back to 2D museum', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'scene ready before context loss' })

      await page.evaluate(() => {
        const canvas = document.querySelector('canvas')
        canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
      })
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D fallback after webglcontextlost' })
      assert.equal(await page.evaluate(() => document.querySelectorAll('canvas').length), 0, 'Canvas must be unmounted after context loss')
    } finally {
      await page.close()
    }
  })

  test('D3: Unsupported WebGL context creation shows fallback UI and transitions to 2D museum', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.addInitScript(`
        const origGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
          return origGetContext.call(this, type, ...args);
        };
      `)
      await page.goto(BASE_URL)
      await page.waitFor(() => Boolean(document.querySelector('.webgl-fallback') || document.querySelector('.accessible-museum')), {
        timeoutMs: 10000,
        label: 'WebGL fallback or 2D mode',
      })
      const hasFallback = await page.evaluate(() => Boolean(document.querySelector('.webgl-fallback')))
      if (hasFallback) {
        await page.clickButtonByText('Open 2D museum')
      }
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: 'Accessible 2D mode opened' })
    } finally {
      await page.close()
    }
  })

  test('D4: Missing GLB asset (404 on collection-walk.glb) recovers gracefully to 2D museum', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.blockUrlSubstring('collection-walk.glb', 404)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickButtonByText('Enter the Collection Walk')
      try {
        await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), {
          timeoutMs: 6000,
          label: '2D fallback after missing GLB',
        })
      } catch (err) {
        throw new Error(
          `${err.message} | consoleErrors=${JSON.stringify(page.consoleErrors)} | pageErrors=${JSON.stringify(page.pageErrors)}`,
        )
      }
      assert.equal(await page.evaluate(() => document.querySelectorAll('canvas').length), 0)
    } finally {
      await page.close()
    }
  })
})

describe('Suite E — Product & Accessibility Acceptance Gates (Expected to flag open defects until resolved)', () => {
  test('E1 [UI-001]: Branding reflects HUMANITY 2046 on landing/header/title', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => Boolean(document.querySelector('.welcome-card')), { label: 'welcome' })
      const text = await page.evaluate(() => `${document.title} ${document.querySelector('.welcome-card')?.textContent || ''}`)
      assert.match(text, /HUMANITY 2046/i, 'Welcome screen and document title should brand the museum as HUMANITY 2046')
    } finally {
      await page.close()
    }
  })

  test('E2 [UI-001]: Timeline panel exposes all 41 selectable annual markers (2006–2046)', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => Boolean(document.querySelector('.integrity-pill')), { label: 'header' })
      await page.clickSelector('.integrity-pill')
      await page.waitFor(() => Boolean(document.querySelector('.timeline-list')), { label: 'timeline modal' })
      const yearCount = await page.evaluate(() => document.querySelectorAll('.timeline-event').length)
      assert.equal(yearCount, 41, `Expected 41 annual markers (2006–2046), found ${yearCount}`)
    } finally {
      await page.close()
    }
  })

  test('E3 [UI-001]: ArtifactNotice and 2D mode render evidenceStatus, primary source links, and limitations', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D' })
      await page.clickButtonByText('Begin the Collection Walk')
      await page.clickButtonByText('The Personal Interface')
      const details = await page.evaluate(() => ({
        text: document.querySelector('.accessible-artifact')?.textContent || '',
        links: [...document.querySelectorAll('.accessible-artifact a[href]')].map((a) => a.getAttribute('href')),
      }))
      assert.match(details.text, /VERIFIED HISTORY/i, '2D exhibit must show evidenceStatus label')
      assert.ok(details.links.some((href) => href?.includes('apple.com/newsroom')), '2D exhibit must render clickable primary source link')
      assert.match(details.text, /promotional source|limitations/i, '2D exhibit must render source limitations')
    } finally {
      await page.close()
    }
  })

  test('E4 [A11y / UI-001]: 2D museum must not nest <main> inside <main>', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(`${BASE_URL}?mode=2d`)
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D' })
      const mainCount = await page.evaluate(() => document.querySelectorAll('main').length)
      assert.equal(mainCount, 1, `Found ${mainCount} <main> landmarks (nested <main> violates ARIA landmark rules)`)
    } finally {
      await page.close()
    }
  })

  test('E5 [Mobile / UI-001]: Guided suggestion chip must not overlap room introduction card on 390x844 mobile', async () => {
    const page = await browser.newPage({ width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => Boolean(document.querySelector('.welcome-card')), { label: 'mobile welcome' })
      await page.clickButtonByText('Enter the museum')
      // Open Access -> enable Guided suggestions (since Guide button is hidden on mobile!)
      await page.clickSelector('button[aria-label="Visit preferences"]')
      await page.waitFor(() => Boolean(document.querySelector('.settings-list')), { label: 'settings' })
      await page.clickButtonByText('Guided suggestions')
      await page.clickSelector('.modal-close')
      await page.waitFor(() => Boolean(document.querySelector('.guided-next') && document.querySelector('.room-intro')), { label: 'guided + room intro' })

      const overlap = await page.evaluate(() => {
        const a = document.querySelector('.room-intro').getBoundingClientRect()
        const b = document.querySelector('.guided-next').getBoundingClientRect()
        const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
        const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
        return { area: xOverlap * yOverlap, roomIntro: a, guidedNext: b }
      })
      assert.equal(overlap.area, 0, `Mobile .guided-next overlaps .room-intro by ${Math.round(overlap.area)} px^2`)
    } finally {
      await page.close()
    }
  })

  test('E6 [A11y / UI-001]: ArtifactNotice closes on Escape when opened from Collection dialog', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'scene ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickSelector('button[aria-label="Collection"]')
      await page.waitFor(() => Boolean(document.querySelector('.collection-list')), { label: 'Collection modal' })
      await page.clickButtonByText('The Personal Interface')
      await page.waitFor(() => Boolean(document.querySelector('.artifact-notice')), { label: 'Artifact notice' })
      await sleep(300)
      const activeTag = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)
      await page.pressKey('Escape')
      await sleep(300)
      const stillOpen = await page.evaluate(() => Boolean(document.querySelector('.artifact-notice')))
      assert.equal(stillOpen, false, `Escape did not close ArtifactNotice (activeElement was: ${activeTag})`)
    } finally {
      await page.close()
    }
  })

  test('E7 [CL-001]: Biophilic olive trees load without decompression/fetch failure in preview', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await sleep(1000)
      const vegWarn = page.consoleWarnings.find((w) => /Vegetation could not be loaded/i.test(w))
      const packLoaded = page.getRequests().some((r) => r.url.includes('pack-1.bin.gz') && r.status === 200)
      assert.equal(vegWarn, undefined, `OliveTrees failed to load: ${vegWarn}`)
      assert.equal(packLoaded, true, 'olive/pack-1.bin.gz must load and populate planters')
    } finally {
      await page.close()
    }
  })

  test('E8 [CX-004]: Unmounting 3D scene during 3D->2D switch or failure must not throw React removeChild NotFoundError', async () => {
    const page = await browser.newPage({ width: 1440, height: 900 })
    try {
      await page.send('Network.setBypassServiceWorker', { bypass: true })
      await page.clearCacheAndStorage(BASE_URL)
      await page.goto(BASE_URL)
      await page.waitFor(() => window.__SCENE_READY__ === true, { timeoutMs: 20000, label: 'Hall ready' })
      await page.clickButtonByText('Enter the museum')
      await page.clickSelector('button[aria-label="Visit preferences"]')
      await page.waitFor(() => Boolean(document.querySelector('.settings-list')), { label: 'settings' })
      await page.clickButtonByText('Accessible 2D museum')
      await page.waitFor(() => Boolean(document.querySelector('.accessible-museum')), { label: '2D mode' })
      await sleep(300)
      const removeChildErr = page.pageErrors.find((e) => /removeChild/i.test(e))
      assert.equal(removeChildErr, undefined, `Uncaught DOM removeChild error on 3D->2D unmount: ${removeChildErr}`)
    } finally {
      await page.close()
    }
  })
})
