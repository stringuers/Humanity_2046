import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../app/package.json', import.meta.url))
const { build } = require('esbuild')
const result = await build({
  stdin: {
    contents: "export {curatedExhibits,firstSliceExhibit} from './app/src/data/exhibitions'; export {validateContentCatalog} from './app/src/engine/contentValidation'",
    resolveDir: fileURLToPath(new URL('../', import.meta.url)),
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
  tsconfig: fileURLToPath(new URL('../app/tsconfig.app.json', import.meta.url)),
})
const { curatedExhibits, firstSliceExhibit, validateContentCatalog } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
const knownIds = ['personal-interface', 'genome-editors', 'pluto-encounter', 'learning-machine', 'golden-eye', 'ocean-commons']

test('curated handoff validates with both new and legacy cross-exhibit references', () => {
  assert.equal(curatedExhibits.length, 6)
  assert.equal(firstSliceExhibit.id, 'messenger-cure')
  assert.ok(validateContentCatalog(curatedExhibits, knownIds).valid)
})

for (const [name, change] of [
  ['script URL', (items) => { items[0].sources[0].url = 'javascript:alert(1)' }],
  ['credentials in URL', (items) => { items[0].sources[0].url = 'https://user:password@example.org/source' }],
  ['asset traversal', (items) => { items[0].visualAsset.url = '/models/../private.glb' }],
  ['future presented as history', (items) => { items[0].year = 2040 }],
  ['unknown reference', (items) => { items[0].relatedExhibitIds = ['missing'] }],
  ['impossible date', (items) => { items[0].sources[0].accessedAt = '2026-02-30' }],
  ['duplicate exhibit', (items) => { items.push(structuredClone(items[0])) }],
  ['missing scenario assumptions', (items) => { items.find((item) => item.scenario).scenario.assumptions = [] }],
  ['missing historical sources', (items) => { items[0].sources = [] }],
]) {
  test(`rejects ${name}`, () => {
    const items = structuredClone(curatedExhibits)
    change(items)
    assert.equal(validateContentCatalog(items, knownIds).valid, false)
  })
}
