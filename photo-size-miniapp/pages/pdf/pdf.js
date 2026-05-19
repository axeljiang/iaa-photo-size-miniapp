const { buildId, formatBytes } = require('../../utils/util')
const { addRecord, readRecords } = require('../../utils/records')
const { buildPdfFromJpegs } = require('../../utils/pdf')

const MAX_IMAGES = 9
const MAX_SIDE = 1400
const CANCEL_ERROR_CODE = 'PDF_JOB_CANCELLED'

Page({
  data: {
    images: [],
    pdfPath: '',
    pdfName: '',
    pdfSizeText: '',
    isWorking: false
  },

  onUnload() {
    this.pageUnloaded = true
    this.activeJobId = ''

    if (this.data.isWorking) {
      this.setData({ isWorking: false })
    }
  },

  chooseImages() {
    if (this.data.isWorking) {
      wx.showToast({ title: '正在生成，请稍后再选', icon: 'none' })
      return
    }

    const remaining = MAX_IMAGES - this.data.images.length
    if (remaining <= 0) {
      wx.showToast({ title: '最多选择9张图片', icon: 'none' })
      return
    }

    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        if (this.pageUnloaded) {
          return
        }

        const files = res.tempFiles || []
        const paths = files.map(file => file && file.tempFilePath).filter(Boolean)
        this.loadImages(paths)
      },
      fail: (error) => {
        if (this.pageUnloaded || (error && error.errMsg && error.errMsg.indexOf('cancel') !== -1)) {
          return
        }
        wx.showToast({ title: '选择图片失败', icon: 'none' })
      }
    })
  },

  loadImages(paths) {
    if (!Array.isArray(paths) || !paths.length || this.pageUnloaded) {
      return
    }

    const remaining = MAX_IMAGES - this.data.images.length
    if (remaining <= 0) {
      wx.showToast({ title: '最多选择9张图片', icon: 'none' })
      return
    }

    const selectedPaths = paths.slice(0, remaining)
    const loaded = []
    let pending = selectedPaths.length

    selectedPaths.forEach((path, index) => {
      wx.getImageInfo({
        src: path,
        success: (info) => {
          loaded[index] = {
            id: buildId('pdf_image'),
            path,
            width: Number(info.width) || 0,
            height: Number(info.height) || 0
          }
        },
        complete: () => {
          pending -= 1
          if (pending === 0 && !this.pageUnloaded) {
            this.finishLoadingImages(loaded.filter(Boolean), selectedPaths.length)
          }
        }
      })
    })
  },

  finishLoadingImages(loadedImages, attemptedCount) {
    if (!loadedImages.length) {
      wx.showToast({ title: '图片读取失败', icon: 'none' })
      return
    }

    const images = this.data.images.concat(loadedImages).slice(0, MAX_IMAGES)
    const update = {
      images,
      pdfPath: '',
      pdfName: '',
      pdfSizeText: ''
    }

    this.setData(update)

    if (loadedImages.length < attemptedCount) {
      wx.showToast({ title: '部分图片读取失败', icon: 'none' })
    }
  },

  moveUp(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (!Number.isInteger(index) || index <= 0 || index >= this.data.images.length || this.data.isWorking) {
      return
    }

    const images = this.data.images.slice()
    const current = images[index]
    images[index] = images[index - 1]
    images[index - 1] = current
    this.setData(this.withClearedResult({ images }))
  },

  moveDown(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (!Number.isInteger(index) || index < 0 || index >= this.data.images.length - 1 || this.data.isWorking) {
      return
    }

    const images = this.data.images.slice()
    const current = images[index]
    images[index] = images[index + 1]
    images[index + 1] = current
    this.setData(this.withClearedResult({ images }))
  },

  removeImage(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (!Number.isInteger(index) || index < 0 || index >= this.data.images.length || this.data.isWorking) {
      return
    }

    const images = this.data.images.slice()
    images.splice(index, 1)
    this.setData(this.withClearedResult({ images }))
  },

  withClearedResult(update) {
    return Object.assign({
      pdfPath: '',
      pdfName: '',
      pdfSizeText: ''
    }, update)
  },

  generatePdf() {
    if (!this.data.images.length || this.data.isWorking) {
      return
    }

    const job = this.createJobSnapshot()
    this.activeJobId = job.id
    this.setData({
      isWorking: true,
      pdfPath: '',
      pdfName: '',
      pdfSizeText: ''
    })

    this.exportImagesForPdf(job)
      .then((images) => this.writePdf(images, job))
      .catch((error) => {
        if (this.isCancelError(error)) {
          return
        }
        this.failPdf(job, error && error.message ? error.message : 'PDF 生成失败')
      })
  },

  createJobSnapshot() {
    return {
      id: `${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      images: this.data.images.slice(0, MAX_IMAGES)
    }
  },

  createCancelError() {
    const error = new Error('PDF 任务已取消')
    error.code = CANCEL_ERROR_CODE
    return error
  },

  isCancelError(error) {
    return error && error.code === CANCEL_ERROR_CODE
  },

  isJobActive(job) {
    return !this.pageUnloaded && job && job.id === this.activeJobId
  },

  exportImagesForPdf(job) {
    return job.images.reduce((promise, image) => {
      return promise.then((items) => {
        if (!this.isJobActive(job)) {
          return Promise.reject(this.createCancelError())
        }
        return this.exportSingleImage(image, job).then((item) => items.concat(item))
      })
    }, Promise.resolve([]))
  },

  exportSingleImage(item, job) {
    return new Promise((resolve, reject) => {
      if (!this.isJobActive(job)) {
        reject(this.createCancelError())
        return
      }

      const query = wx.createSelectorQuery()
      query
        .select('#pdfCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!this.isJobActive(job)) {
            reject(this.createCancelError())
            return
          }

          const canvas = res && res[0] && res[0].node
          if (!canvas || typeof canvas.createImage !== 'function' || typeof canvas.getContext !== 'function') {
            reject(new Error('画布初始化失败'))
            return
          }

          const image = canvas.createImage()
          image.onload = () => {
            if (!this.isJobActive(job)) {
              reject(this.createCancelError())
              return
            }

            try {
              const widthSource = Number(image.width) || Number(item.width) || 0
              const heightSource = Number(image.height) || Number(item.height) || 0
              const scale = Math.min(1, MAX_SIDE / Math.max(widthSource, heightSource))
              const width = Math.max(1, Math.round(widthSource * scale))
              const height = Math.max(1, Math.round(heightSource * scale))
              const context = canvas.getContext('2d')

              if (!Number.isFinite(width) || !Number.isFinite(height) || !context) {
                reject(new Error('图片尺寸无效'))
                return
              }

              canvas.width = width
              canvas.height = height
              context.fillStyle = '#ffffff'
              context.fillRect(0, 0, width, height)
              context.drawImage(image, 0, 0, width, height)

              wx.canvasToTempFilePath({
                canvas,
                fileType: 'jpg',
                quality: 0.86,
                success: (fileRes) => {
                  if (!this.isJobActive(job)) {
                    reject(this.createCancelError())
                    return
                  }

                  try {
                    const fs = wx.getFileSystemManager()
                    const bytes = fs.readFileSync(fileRes.tempFilePath)
                    resolve({ bytes, width, height })
                  } catch (error) {
                    reject(new Error('图片转换失败'))
                  }
                },
                fail: () => {
                  reject(this.isJobActive(job) ? new Error('图片转换失败') : this.createCancelError())
                }
              })
            } catch (error) {
              reject(new Error('图片绘制失败'))
            }
          }
          image.onerror = () => {
            reject(this.isJobActive(job) ? new Error('图片加载失败') : this.createCancelError())
          }
          image.src = item.path
        })
    })
  },

  writePdf(images, job) {
    if (!this.isJobActive(job)) {
      return
    }

    let pdfBytes
    try {
      pdfBytes = buildPdfFromJpegs(images)
    } catch (error) {
      this.failPdf(job, 'PDF 生成失败')
      return
    }

    const fs = wx.getFileSystemManager()
    const pdfName = `照片改大小_${Date.now()}.pdf`
    const pdfPath = `${wx.env.USER_DATA_PATH}/${pdfName}`
    const data = pdfBytes.byteOffset === 0 && pdfBytes.byteLength === pdfBytes.buffer.byteLength
      ? pdfBytes.buffer
      : pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength)

    fs.writeFile({
      filePath: pdfPath,
      data,
      success: () => {
        if (!this.isJobActive(job)) {
          return
        }

        this.activeJobId = ''
        this.setData({
          pdfPath,
          pdfName,
          pdfSizeText: formatBytes(pdfBytes.length),
          isWorking: false
        })

        const recordId = buildId('pdf')
        addRecord({
          id: recordId,
          type: 'pdf',
          title: '图片转PDF',
          resultPath: pdfPath,
          resultBytes: pdfBytes.length,
          meta: {
            pageCount: images.length
          }
        })

        this.warnIfRecordMissing(recordId)
      },
      fail: () => this.failPdf(job, 'PDF 写入失败')
    })
  },

  warnIfRecordMissing(recordId) {
    if (!readRecords().some(record => record.id === recordId)) {
      wx.showToast({ title: '记录保存失败', icon: 'none' })
    }
  },

  failPdf(job, message) {
    if (job && !this.isJobActive(job)) {
      return
    }

    this.activeJobId = ''
    this.setData({ isWorking: false })
    wx.showToast({ title: message || 'PDF 生成失败', icon: 'none' })
  },

  openPdf() {
    if (!this.data.pdfPath) {
      return
    }

    wx.openDocument({
      filePath: this.data.pdfPath,
      fileType: 'pdf',
      fail: () => wx.showToast({ title: '预览失败', icon: 'none' })
    })
  }
})
