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

  delete require.cache[require.resolve('../pages/resize/resize.js')]
  require('../pages/resize/resize.js')

  assert.ok(pageDefinition)

  const preloadContext = createContext()
  preloadContext.onLoad({ template: 'xuexin' })
  assert.strictEqual(preloadContext.data.targetWidth, 480)
  assert.strictEqual(preloadContext.data.targetHeight, 640)
  assert.strictEqual(preloadContext.data.selectedTemplateId, 'xuexin')

  const invalidContext = createContext()
  assert.doesNotThrow(() => invalidContext.onLoad({ template: 'missing-template' }))
  assert.strictEqual(invalidContext.data.selectedTemplateId, '')

  const widthRatioContext = createContext()
  widthRatioContext.setData({ originalWidth: 1000, originalHeight: 500, keepRatio: true })
  widthRatioContext.inputWidth({ detail: { value: '400' } })
  assert.strictEqual(widthRatioContext.data.targetWidth, 400)
  assert.strictEqual(widthRatioContext.data.targetHeight, 200)

  const heightRatioContext = createContext()
  heightRatioContext.setData({ originalWidth: 1000, originalHeight: 500, keepRatio: true })
  heightRatioContext.inputHeight({ detail: { value: '250' } })
  assert.strictEqual(heightRatioContext.data.targetWidth, 500)
  assert.strictEqual(heightRatioContext.data.targetHeight, 250)

  const tallRatioContext = createContext()
  tallRatioContext.setData({ originalWidth: 1, originalHeight: 10000, keepRatio: true })
  tallRatioContext.inputWidth({ detail: { value: '4096' } })
  assert.strictEqual(tallRatioContext.data.targetWidth, 4096)
  assert.strictEqual(tallRatioContext.data.targetHeight, 4096)

  const wideRatioContext = createContext()
  wideRatioContext.setData({ originalWidth: 10000, originalHeight: 1, keepRatio: true })
  wideRatioContext.inputHeight({ detail: { value: '4096' } })
  assert.strictEqual(wideRatioContext.data.targetWidth, 4096)
  assert.strictEqual(wideRatioContext.data.targetHeight, 4096)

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
    id: 'resize-job',
    sourcePath: '/tmp/source.jpg',
    originalBytes: 32000,
    originalWidth: 1000,
    originalHeight: 500,
    targetWidth: 480,
    targetHeight: 640,
    selectedTemplateId: 'xuexin',
    selectedTemplateName: '学信网'
  }
  resultContext.activeJobId = job.id
  resultContext.storeResult(job, '/tmp/result.jpg', 28000)

  const records = readRecords()
  assert.strictEqual(records.length, 1)
  assert.strictEqual(records[0].type, 'resize')
  assert.strictEqual(records[0].title, '修改尺寸')
  assert.strictEqual(records[0].width, 480)
  assert.strictEqual(records[0].height, 640)
  assert.deepStrictEqual(records[0].meta, {
    originalWidth: 1000,
    originalHeight: 500,
    templateId: 'xuexin',
    templateName: '学信网'
  })

  const recordFailContext = createContext()
  const recordFailWx = installWx({ setShouldThrow: true })
  recordFailContext.activeJobId = job.id
  recordFailContext.storeResult(job, '/user/result.jpg', 28000)
  assert.strictEqual(recordFailWx.toasts[0].title, '记录保存失败')

  console.log('resize page tests passed')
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
