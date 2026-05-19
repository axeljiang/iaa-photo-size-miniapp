const assert = require('assert')
const { RECORDS_KEY, readRecords } = require('../utils/records')

const originalPage = global.Page
const originalWx = global.wx

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function loadPage(modulePath) {
  let pageDefinition
  global.Page = (definition) => {
    pageDefinition = definition
  }
  delete require.cache[require.resolve(modulePath)]
  require(modulePath)
  assert.ok(pageDefinition)
  return pageDefinition
}

function createContext(pageDefinition) {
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
  const calls = {
    saveFile: []
  }
  let storedValue = []

  global.wx = {
    showToast() {},
    getFileInfo(fileOptions) {
      if (options.getFileInfoShouldFail) {
        fileOptions.fail()
        return
      }
      fileOptions.success({ size: options.fileSize || 1024 })
    },
    saveFile(saveOptions) {
      calls.saveFile.push(saveOptions)
      if (options.saveFileShouldFail) {
        saveOptions.fail()
        return
      }
      saveOptions.success({ savedFilePath: options.savedFilePath || '/user/saved.jpg' })
    },
    getStorageSync(key) {
      assert.strictEqual(key, RECORDS_KEY)
      return storedValue
    },
    setStorageSync(key, value) {
      assert.strictEqual(key, RECORDS_KEY)
      storedValue = value
    }
  }

  return calls
}

async function testCompressPersistsFinalImage() {
  const compressPage = loadPage('../pages/compress/compress.js')
  const context = createContext(compressPage)
  const calls = installWx({ fileSize: 25000, savedFilePath: '/user/compress-result.jpg' })
  const job = {
    id: 'compress-job',
    sourcePath: '/tmp/source.jpg',
    originalBytes: 30000,
    width: 100,
    height: 100,
    targetKb: 30
  }

  context.activeJobId = job.id
  context.data.processing = true

  await context.afterExport(job, '/tmp/compress-temp.jpg', 0.28)

  assert.strictEqual(calls.saveFile.length, 1)
  assert.strictEqual(calls.saveFile[0].tempFilePath, '/tmp/compress-temp.jpg')
  assert.strictEqual(context.data.resultPath, '/user/compress-result.jpg')

  const records = readRecords()
  assert.strictEqual(records.length, 1)
  assert.strictEqual(records[0].type, 'compress')
  assert.strictEqual(records[0].resultPath, '/user/compress-result.jpg')
}

async function testCompressDoesNotRecordTemporaryPathWhenPersistenceFails() {
  const compressPage = loadPage('../pages/compress/compress.js')
  const context = createContext(compressPage)
  installWx({ fileSize: 25000, saveFileShouldFail: true })
  const job = {
    id: 'compress-fail-job',
    sourcePath: '/tmp/source.jpg',
    originalBytes: 30000,
    width: 100,
    height: 100,
    targetKb: 30
  }

  context.activeJobId = job.id
  context.data.processing = true

  await assert.rejects(
    () => context.afterExport(job, '/tmp/compress-temp.jpg', 0.28),
    /保存本地文件失败/
  )
  assert.deepStrictEqual(readRecords(), [])
}

async function testResizePersistsFinalImage() {
  const resizePage = loadPage('../pages/resize/resize.js')
  const context = createContext(resizePage)
  const calls = installWx({ fileSize: 28000, savedFilePath: '/user/resize-result.jpg' })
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

  context.activeJobId = job.id
  context.data.processing = true

  await context.afterExport(job, '/tmp/resize-temp.jpg')

  assert.strictEqual(calls.saveFile.length, 1)
  assert.strictEqual(calls.saveFile[0].tempFilePath, '/tmp/resize-temp.jpg')
  assert.strictEqual(context.data.resultPath, '/user/resize-result.jpg')

  const records = readRecords()
  assert.strictEqual(records.length, 1)
  assert.strictEqual(records[0].type, 'resize')
  assert.strictEqual(records[0].resultPath, '/user/resize-result.jpg')
}

async function testResizeDoesNotRecordTemporaryPathWhenPersistenceFails() {
  const resizePage = loadPage('../pages/resize/resize.js')
  const context = createContext(resizePage)
  installWx({ fileSize: 28000, saveFileShouldFail: true })
  const job = {
    id: 'resize-fail-job',
    sourcePath: '/tmp/source.jpg',
    originalBytes: 32000,
    originalWidth: 1000,
    originalHeight: 500,
    targetWidth: 480,
    targetHeight: 640
  }

  context.activeJobId = job.id
  context.data.processing = true

  await assert.rejects(
    () => context.afterExport(job, '/tmp/resize-temp.jpg'),
    /保存本地文件失败/
  )
  assert.deepStrictEqual(readRecords(), [])
}

async function main() {
  await testCompressPersistsFinalImage()
  await testCompressDoesNotRecordTemporaryPathWhenPersistenceFails()
  await testResizePersistsFinalImage()
  await testResizeDoesNotRecordTemporaryPathWhenPersistenceFails()

  console.log('image persistence tests passed')
}

main()
  .finally(() => {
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
  })
  .catch((error) => {
    setImmediate(() => {
      throw error
    })
  })
