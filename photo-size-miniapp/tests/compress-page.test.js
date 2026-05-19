const assert = require('assert')
const { RECORDS_KEY, readRecords } = require('../utils/records')

let pageDefinition
const originalPage = global.Page
const originalWx = global.wx

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function createContext() {
  const context = {
    data: cloneData(pageDefinition.data),
    setData(update) {
      this.data = Object.assign({}, this.data, update)
    }
  }

  Object.keys(pageDefinition).forEach((key) => {
    if (key !== 'data' && typeof pageDefinition[key] === 'function') {
      context[key] = pageDefinition[key].bind(context)
    }
  })

  return context
}

function installWx(options = {}) {
  const toasts = []
  let storedValue = []

  global.wx = {
    showToast(options) {
      toasts.push(options)
    },
    getStorageSync(key) {
      assert.strictEqual(key, RECORDS_KEY)
      return storedValue
    },
    setStorageSync(key, value) {
      assert.strictEqual(key, RECORDS_KEY)
      if (options.setShouldThrow) {
        throw new Error('storage failed')
      }
      storedValue = value
    }
  }

  return { toasts }
}

try {
  global.Page = (definition) => {
    pageDefinition = definition
  }
  installWx()

  delete require.cache[require.resolve('../pages/compress/compress.js')]
  require('../pages/compress/compress.js')

  assert.ok(pageDefinition)

  const rawInputContext = createContext()
  rawInputContext.inputCustomKb({ detail: { value: '5' } })
  assert.strictEqual(rawInputContext.data.customKb, '5')
  assert.notStrictEqual(rawInputContext.data.targetKb, 10)

  const commitContext = createContext()
  commitContext.inputCustomKb({ detail: { value: '5' } })
  commitContext.commitCustomKb()
  assert.strictEqual(commitContext.data.customKb, '10')
  assert.strictEqual(commitContext.data.targetKb, 10)

  const presetContext = createContext()
  presetContext.setData({ targetKb: 20, customKb: '' })
  assert.strictEqual(presetContext.normalizeCustomKb({ showToast: true }), true)
  assert.strictEqual(presetContext.data.targetKb, 20)
  assert.strictEqual(presetContext.data.customKb, '')

  const cancelContext = createContext()
  const cancelWx = installWx()
  const activeJob = { id: 'active-job' }
  cancelContext.activeJobId = activeJob.id
  cancelContext.data.processing = true
  cancelContext.failJob(activeJob, cancelContext.createCancelError())
  assert.strictEqual(cancelWx.toasts.length, 0)
  assert.strictEqual(cancelContext.data.processing, true)

  const resultContext = createContext()
  installWx()
  const job = {
    id: 'store-job',
    sourcePath: '/tmp/source.jpg',
    originalBytes: 30000,
    width: 100,
    height: 100,
    targetKb: 20
  }
  resultContext.activeJobId = job.id
  resultContext.storeResult(job, '/tmp/result.jpg', 25000, 0.28)

  assert.strictEqual(resultContext.data.targetMet, false)
  assert.strictEqual(
    resultContext.data.resultNoticeText,
    '已尽力压缩，当前大小仍高于目标，请尝试调高目标大小或先修改尺寸。'
  )

  const records = readRecords()
  assert.strictEqual(records.length, 1)
  assert.deepStrictEqual(records[0].meta, { targetKb: 20, targetMet: false, quality: 28 })

  const recordFailContext = createContext()
  const recordFailWx = installWx({ setShouldThrow: true })
  recordFailContext.activeJobId = job.id
  recordFailContext.storeResult(job, '/user/result.jpg', 18000, 0.92)
  assert.strictEqual(recordFailWx.toasts[0].title, '记录保存失败')

  console.log('compress page tests passed')
} finally {
  if (originalPage === undefined) {
    delete global.Page
  } else {
    global.Page = originalPage
  }

  if (originalWx === undefined) {
    delete global.wx
  } else {
    global.wx = originalWx
  }
}
