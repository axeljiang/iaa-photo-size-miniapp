const assert = require('assert')
const fs = require('fs')
const path = require('path')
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

function createCanvas(options) {
  const context = {
    fillStyle: '',
    fillRect() {},
    drawImage() {}
  }

  return {
    width: 1,
    height: 1,
    getContext() {
      return context
    },
    createImage() {
      const image = {
        width: options.canvasWidth || 100,
        height: options.canvasHeight || 100
      }

      Object.defineProperty(image, 'src', {
        set() {
          setImmediate(() => {
            if (options.imageShouldFail && typeof image.onerror === 'function') {
              image.onerror()
              return
            }

            if (typeof image.onload === 'function') {
              image.onload()
            }
          })
        }
      })

      return image
    }
  }
}

function installWx(options = {}) {
  const toasts = []
  const chooseCalls = []
  const writes = []
  const openedDocs = []
  let storedValue = []

  global.wx = {
    env: {
      USER_DATA_PATH: '/tmp/photo-size'
    },
    showToast(toastOptions) {
      toasts.push(toastOptions)
    },
    chooseMedia(chooseOptions) {
      chooseCalls.push(chooseOptions)
    },
    getImageInfo(infoOptions) {
      const match = String(infoOptions.src).match(/(\d+)x(\d+)/)
      if (match && !options.imageInfoShouldFail) {
        infoOptions.success({ width: Number(match[1]), height: Number(match[2]) })
      }
      if (typeof infoOptions.complete === 'function') {
        infoOptions.complete()
      }
    },
    createSelectorQuery() {
      return {
        select() {
          return this
        },
        fields() {
          return this
        },
        exec(callback) {
          callback([{ node: options.missingCanvas ? null : createCanvas(options) }])
        }
      }
    },
    canvasToTempFilePath(canvasOptions) {
      if (options.canvasShouldFail) {
        canvasOptions.fail()
        return
      }
      canvasOptions.success({ tempFilePath: '/tmp/canvas-output.jpg' })
    },
    getFileSystemManager() {
      return {
        readFileSync() {
          if (options.readShouldFail) {
            throw new Error('read failed')
          }
          return options.readBytes || new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
        },
        writeFile(writeOptions) {
          writes.push(writeOptions)
          if (options.writeShouldFail) {
            writeOptions.fail()
            return
          }
          writeOptions.success()
        }
      }
    },
    openDocument(options) {
      openedDocs.push(options)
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

  return { chooseCalls, openedDocs, toasts, writes }
}

function flushAsync() {
  return new Promise(resolve => setImmediate(resolve))
}

async function main() {
  global.Page = (definition) => {
    pageDefinition = definition
  }
  installWx()

  delete require.cache[require.resolve('../pages/pdf/pdf.js')]
  require('../pages/pdf/pdf.js')

  assert.ok(pageDefinition)
  assert.strictEqual(typeof pageDefinition.sharePdf, 'undefined')

  const wxml = fs.readFileSync(path.join(__dirname, '../pages/pdf/pdf.wxml'), 'utf8')
  assert.ok(!wxml.includes('转发给好友'))
  assert.ok(!wxml.includes('bindtap="sharePdf"'))
  assert.ok(wxml.includes('不登录'))
  assert.ok(wxml.includes('不采集手机号'))
  assert.ok(wxml.includes('不上传服务器'))

  const chooseContext = createContext()
  const chooseWx = installWx()
  chooseContext.setData({
    images: Array.from({ length: 8 }, (_, index) => ({ id: `image_${index}`, path: `/tmp/${index}.jpg` }))
  })
  chooseContext.chooseImages()
  assert.strictEqual(chooseWx.chooseCalls.length, 1)
  assert.strictEqual(chooseWx.chooseCalls[0].count, 1)
  assert.deepStrictEqual(chooseWx.chooseCalls[0].mediaType, ['image'])
  assert.deepStrictEqual(chooseWx.chooseCalls[0].sourceType, ['album'])

  const fullContext = createContext()
  const fullWx = installWx()
  fullContext.setData({
    images: Array.from({ length: 9 }, (_, index) => ({ id: `image_${index}`, path: `/tmp/${index}.jpg` }))
  })
  fullContext.chooseImages()
  assert.strictEqual(fullWx.chooseCalls.length, 0)
  assert.strictEqual(fullWx.toasts[0].title, '最多选择9张图片')

  const snapshotContext = createContext()
  snapshotContext.setData({
    images: Array.from({ length: 10 }, (_, index) => ({ id: `image_${index}`, path: `/tmp/${index}.jpg` }))
  })
  assert.strictEqual(snapshotContext.createJobSnapshot().images.length, 9)

  const loadContext = createContext()
  installWx()
  loadContext.setData({ pdfPath: '/tmp/old.pdf', pdfName: 'old.pdf' })
  loadContext.loadImages(Array.from({ length: 10 }, (_, index) => `/tmp/${100 + index}x200_${index}.jpg`))
  assert.strictEqual(loadContext.data.images.length, 9)
  assert.strictEqual(loadContext.data.images[0].width, 100)
  assert.strictEqual(loadContext.data.images[0].height, 200)
  assert.strictEqual(loadContext.data.pdfPath, '')

  const orderContext = createContext()
  orderContext.setData({
    images: [
      { id: 'a', path: '/tmp/a.jpg' },
      { id: 'b', path: '/tmp/b.jpg' },
      { id: 'c', path: '/tmp/c.jpg' }
    ],
    pdfPath: '/tmp/old.pdf',
    pdfName: 'old.pdf'
  })
  orderContext.moveDown({ currentTarget: { dataset: { index: 0 } } })
  assert.deepStrictEqual(orderContext.data.images.map(item => item.id), ['b', 'a', 'c'])
  orderContext.moveUp({ currentTarget: { dataset: { index: 2 } } })
  assert.deepStrictEqual(orderContext.data.images.map(item => item.id), ['b', 'c', 'a'])
  orderContext.removeImage({ currentTarget: { dataset: { index: 1 } } })
  assert.deepStrictEqual(orderContext.data.images.map(item => item.id), ['b', 'a'])
  assert.strictEqual(orderContext.data.pdfPath, '')

  const generateContext = createContext()
  const generateWx = installWx()
  generateContext.setData({
    images: [{ id: 'a', path: '/tmp/a.jpg', width: 100, height: 100 }]
  })
  generateContext.generatePdf()
  await flushAsync()
  await flushAsync()

  assert.strictEqual(generateWx.writes.length, 1)
  assert.strictEqual(generateContext.data.isWorking, false)
  assert.ok(generateContext.data.pdfPath.endsWith('.pdf'))
  assert.ok(generateContext.data.pdfSizeText.endsWith('KB'))

  const generatedRecords = readRecords()
  assert.strictEqual(generatedRecords[0].type, 'pdf')
  assert.strictEqual(generatedRecords[0].title, '图片转PDF')
  assert.strictEqual(generatedRecords[0].resultPath, generateContext.data.pdfPath)
  assert.strictEqual(generatedRecords[0].meta.pageCount, 1)

  const recordFailContext = createContext()
  const recordFailWx = installWx({ setShouldThrow: true })
  const recordFailJob = recordFailContext.createJobSnapshot()
  recordFailContext.activeJobId = recordFailJob.id
  recordFailContext.writePdf([
    { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 100, height: 100 }
  ], recordFailJob)
  assert.strictEqual(recordFailWx.writes.length, 1)
  assert.strictEqual(recordFailWx.toasts[0].title, '记录保存失败')

  const writeFailContext = createContext()
  const writeFailWx = installWx({ writeShouldFail: true })
  writeFailContext.setData({ isWorking: true })
  const writeFailJob = writeFailContext.createJobSnapshot()
  writeFailContext.activeJobId = writeFailJob.id
  writeFailContext.writePdf([
    { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 100, height: 100 }
  ], writeFailJob)
  assert.strictEqual(writeFailWx.writes.length, 1)
  assert.strictEqual(writeFailContext.data.isWorking, false)
  assert.strictEqual(writeFailContext.data.pdfPath, '')
  assert.strictEqual(writeFailWx.toasts[0].title, 'PDF 写入失败')

  const openContext = createContext()
  const openWx = installWx()
  openContext.setData({ pdfPath: '/tmp/photo-size/result.pdf' })
  openContext.openPdf()
  assert.strictEqual(openWx.openedDocs[0].filePath, '/tmp/photo-size/result.pdf')
  assert.strictEqual(openWx.openedDocs[0].fileType, 'pdf')

  console.log('pdf page tests passed')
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
