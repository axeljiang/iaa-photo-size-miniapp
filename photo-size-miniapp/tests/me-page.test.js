const assert = require('assert')
const fs = require('fs')
const path = require('path')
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
  const modals = []
  const toasts = []
  let storedValue = options.records || []

  global.wx = {
    showModal(modalOptions) {
      modals.push(modalOptions)
      modalOptions.success({ confirm: !!options.modalConfirm })
    },
    showToast(toastOptions) {
      toasts.push(toastOptions)
    },
    getStorageSync(key) {
      assert.strictEqual(key, RECORDS_KEY)
      if (options.getShouldThrow) {
        throw new Error('read failed')
      }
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

  return { modals, toasts }
}

try {
  global.Page = (definition) => {
    pageDefinition = definition
  }
  installWx()

  delete require.cache[require.resolve('../pages/me/me.js')]
  require('../pages/me/me.js')

  assert.ok(pageDefinition)

  const context = createContext()
  assert.strictEqual(context.data.faqItems.length, 4)
  assert.deepStrictEqual(context.data.faqItems.map(item => item.question), [
    '照片怎么改KB？',
    '图片太大传不上怎么办？',
    '常用证件照规格是不是完整证件照服务？',
    '图片会上传到服务器吗？'
  ])
  assert.ok(context.data.faqItems[0].answer.includes('压缩图片'))
  assert.ok(context.data.faqItems[3].answer.includes('本地处理'))
  assert.ok(context.data.faqItems[3].answer.includes('不登录'))
  assert.ok(context.data.faqItems[3].answer.includes('不采集手机号'))
  assert.ok(context.data.faqItems[3].answer.includes('不主动上传照片'))

  const share = context.onShareAppMessage()
  assert.strictEqual(share.title, '照片改大小：压缩图片、修改尺寸、图片转PDF')
  assert.strictEqual(share.path, '/pages/index/index')

  const wxml = fs.readFileSync(path.join(__dirname, '../pages/me/me.wxml'), 'utf8')
  const jsSource = fs.readFileSync(path.join(__dirname, '../pages/me/me.js'), 'utf8')
  const source = `${wxml}\n${jsSource}`
  assert.ok(wxml.includes('不登录'))
  assert.ok(wxml.includes('不采集手机号'))
  assert.ok(wxml.includes('不主动上传照片'))
  const profileToken = ['get', 'User', 'Profile'].join('')
  const phoneToken = ['get', 'Phone', 'Number'].join('')
  const blockedTokens = [
    profileToken,
    phoneToken,
    ['choose', 'Avatar'].join(''),
    ['wx', ['login'].join('')].join('.'),
    ['wx', ['upload', 'File'].join('')].join('.'),
    `open-type="${phoneToken}"`
  ]
  blockedTokens.forEach((token) => {
    assert.ok(!source.includes(token))
  })

  const records = [{ id: 'record_1', type: 'pdf', title: '图片转PDF', resultPath: '/tmp/a.pdf' }]

  const cancelContext = createContext()
  const cancelWx = installWx({ records, modalConfirm: false })
  cancelContext.clearCache()
  assert.strictEqual(cancelWx.modals[0].title, '清理本地记录')
  assert.ok(cancelWx.modals[0].content.includes('最近处理记录'))
  assert.strictEqual(cancelWx.modals[0].confirmText, '清理')
  assert.strictEqual(cancelWx.modals[0].confirmColor, '#dc2626')
  assert.strictEqual(cancelWx.toasts.length, 0)
  assert.deepStrictEqual(readRecords().map(record => record.id), ['record_1'])

  const confirmContext = createContext()
  const confirmWx = installWx({ records, modalConfirm: true })
  confirmContext.clearCache()
  assert.strictEqual(confirmWx.modals[0].title, '清理本地记录')
  assert.deepStrictEqual(readRecords(), [])
  assert.strictEqual(confirmWx.toasts[0].title, '已清理')

  const failContext = createContext()
  const failWx = installWx({ records, modalConfirm: true, setShouldThrow: true })
  failContext.clearCache()
  assert.deepStrictEqual(readRecords().map(record => record.id), ['record_1'])
  assert.strictEqual(failWx.toasts[0].title, '清理失败')

  const unreadableFailContext = createContext()
  const unreadableFailWx = installWx({
    records,
    modalConfirm: true,
    setShouldThrow: true,
    getShouldThrow: true
  })
  unreadableFailContext.clearCache()
  assert.strictEqual(unreadableFailWx.toasts[0].title, '清理失败')

  installWx()
  saveRecords([{ type: 'compress', title: '压缩图片' }])
  assert.strictEqual(readRecords().length, 1)

  console.log('me page tests passed')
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
