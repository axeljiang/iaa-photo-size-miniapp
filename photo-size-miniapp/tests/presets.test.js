const assert = require('assert')
const {
  compressionTargets,
  sizeTemplates,
  faqItems,
  findTemplateById
} = require('../utils/presets')

assert.deepStrictEqual(compressionTargets.map(item => item.kb), [20, 50, 100, 200, 500])
assert.strictEqual(compressionTargets[0].label, '20KB')
assert.ok(compressionTargets.every(item => item.label === `${item.kb}KB`))
assert.strictEqual(findTemplateById('one-inch').width, 295)
assert.strictEqual(findTemplateById('xuexin').height, 640)
assert.strictEqual(findTemplateById('missing'), null)
assert.ok(sizeTemplates.every(item => item.width > 0 && item.height > 0))
assert.strictEqual(new Set(sizeTemplates.map(item => item.id)).size, sizeTemplates.length)
assert.ok(sizeTemplates.every(item => item.id && item.name && item.note))
assert.ok(faqItems.some(item => item.question.includes('改KB')))

console.log('preset tests passed')
