const assert = require('assert')
const { RECORDS_KEY, saveRecords, readRecords } = require('../utils/records')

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
  const modals = []
  const openedDocs = []
  const previews = []
  let storedValue = options.records || []

  global.wx = {
    showToast(toastOptions) {
      toasts.push(toastOptions)
    },
    showModal(modalOptions) {
      modals.push(modalOptions)
      modalOptions.success({ confirm: !!options.modalConfirm })
    },
    openDocument(openOptions) {
      openedDocs.push(openOptions)
      if (options.openShouldFail && typeof openOptions.fail === 'function') {
        openOptions.fail()
      }
    },
    previewImage(previewOptions) {
      previews.push(previewOptions)
      if (options.previewShouldFail && typeof previewOptions.fail === 'function') {
        previewOptions.fail()
      }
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

  return { modals, openedDocs, previews, toasts }
}

try {
  global.Page = (definition) => {
    pageDefinition = definition
  }
  installWx()

  delete require.cache[require.resolve('../pages/history/history.js')]
  require('../pages/history/history.js')

  assert.ok(pageDefinition)

  const baseTime = new Date(2026, 0, 2, 3, 4).getTime()
  const records = [
    {
      id: 'pdf_1',
      type: 'pdf',
      title: '图片转PDF',
      resultPath: '/tmp/result.pdf',
      resultBytes: 4096,
      meta: { pageCount: 3 },
      createdAt: baseTime
    },
    {
      id: 'image_1',
      type: 'compress',
      title: '压缩图片',
      resultPath: '/tmp/result.jpg',
      resultBytes: 2048,
      width: 480,
      height: 640,
      createdAt: baseTime + 60000
    }
  ]

  const refreshContext = createContext()
  installWx({ records })
  refreshContext.onShow()
  assert.strictEqual(refreshContext.data.records.length, 2)
  assert.strictEqual(refreshContext.data.records[0].title, '图片转PDF')
  assert.strictEqual(refreshContext.data.records[0].detailText, '3 页 PDF')
  assert.strictEqual(refreshContext.data.records[0].sizeText, '结果 4KB')
  assert.ok(refreshContext.data.records[0].timeText.includes('2026/01/02'))
  assert.strictEqual(refreshContext.data.records[1].detailText, '480 x 640px')

  const imageContext = createContext()
  const imageWx = installWx()
  imageContext.openRecord({ currentTarget: { dataset: { path: '/tmp/result.jpg', type: 'resize' } } })
  assert.deepStrictEqual(imageWx.previews[0].urls, ['/tmp/result.jpg'])
  assert.strictEqual(imageWx.previews[0].current, '/tmp/result.jpg')

  const imageFailContext = createContext()
  const imageFailWx = installWx({ previewShouldFail: true })
  imageFailContext.openRecord({ currentTarget: { dataset: { path: '/tmp/result.jpg', type: 'resize' } } })
  assert.strictEqual(imageFailWx.toasts[0].title, '预览失败')

  const pdfContext = createContext()
  const pdfWx = installWx()
  pdfContext.openRecord({ currentTarget: { dataset: { path: '/tmp/result.pdf', type: 'pdf' } } })
  assert.strictEqual(pdfWx.openedDocs[0].filePath, '/tmp/result.pdf')
  assert.strictEqual(pdfWx.openedDocs[0].fileType, 'pdf')

  const pdfFailContext = createContext()
  const pdfFailWx = installWx({ openShouldFail: true })
  pdfFailContext.openRecord({ currentTarget: { dataset: { path: '/tmp/result.pdf', type: 'pdf' } } })
  assert.strictEqual(pdfFailWx.toasts[0].title, '打开失败')

  const missingContext = createContext()
  const missingWx = installWx()
  missingContext.openRecord({ currentTarget: { dataset: { path: '', type: 'pdf' } } })
  assert.strictEqual(missingWx.toasts[0].title, '文件不存在')

  const deleteContext = createContext()
  installWx({ records })
  deleteContext.onShow()
  deleteContext.deleteOne({ currentTarget: { dataset: { id: 'pdf_1' } } })
  assert.deepStrictEqual(deleteContext.data.records.map(record => record.id), ['image_1'])
  assert.deepStrictEqual(readRecords().map(record => record.id), ['image_1'])

  const deleteFailContext = createContext()
  const deleteFailWx = installWx({ records, setShouldThrow: true })
  deleteFailContext.onShow()
  deleteFailContext.deleteOne({ currentTarget: { dataset: { id: 'pdf_1' } } })
  assert.strictEqual(deleteFailWx.toasts[0].title, '记录更新失败')
  assert.deepStrictEqual(deleteFailContext.data.records.map(record => record.id), ['pdf_1', 'image_1'])

  const clearCancelContext = createContext()
  const clearCancelWx = installWx({ records, modalConfirm: false })
  clearCancelContext.onShow()
  clearCancelContext.clearAll()
  assert.strictEqual(clearCancelWx.modals[0].title, '清空记录')
  assert.ok(clearCancelWx.modals[0].content.includes('已生成的本地文件'))
  assert.strictEqual(clearCancelContext.data.records.length, 2)

  const clearConfirmContext = createContext()
  const clearConfirmWx = installWx({ records, modalConfirm: true })
  clearConfirmContext.onShow()
  clearConfirmContext.clearAll()
  assert.strictEqual(clearConfirmWx.modals[0].title, '清空记录')
  assert.deepStrictEqual(clearConfirmContext.data.records, [])
  assert.deepStrictEqual(readRecords(), [])

  const clearFailContext = createContext()
  const clearFailWx = installWx({ records, modalConfirm: true, setShouldThrow: true })
  clearFailContext.onShow()
  clearFailContext.clearAll()
  assert.strictEqual(clearFailWx.toasts[0].title, '记录更新失败')
  assert.deepStrictEqual(clearFailContext.data.records.map(record => record.id), ['pdf_1', 'image_1'])

  const saveContext = createContext()
  installWx()
  saveRecords([{ type: 'pdf', resultPath: '/tmp/next.pdf', resultBytes: 1024, createdAt: 0 }])
  saveContext.refreshRecords()
  assert.strictEqual(saveContext.data.records[0].timeText, '1970/01/01 08:00')

  console.log('history page tests passed')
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
