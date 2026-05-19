const { compressionTargets } = require('../../utils/presets')
const { formatBytes, clampNumber, buildId } = require('../../utils/util')
const { addRecord, readRecords } = require('../../utils/records')

const MAX_CANVAS_SIDE = 1800
const INITIAL_QUALITY = 0.92
const QUALITY_STEP = 0.08
const QUALITY_FLOOR = 0.28
const DEFAULT_TARGET_KB = compressionTargets[2] ? compressionTargets[2].kb : 100
const TARGET_MISS_NOTICE = '已尽力压缩，当前大小仍高于目标，请尝试调高目标大小或先修改尺寸。'
const CANCEL_ERROR_CODE = 'COMPRESS_CANCELLED'

Page({
  data: {
    targets: compressionTargets,
    targetKb: DEFAULT_TARGET_KB,
    customKb: '',
    sourcePath: '',
    originalBytes: 0,
    originalSizeText: '',
    width: 0,
    height: 0,
    dimensionsText: '',
    processing: false,
    resultPath: '',
    resultBytes: 0,
    resultSizeText: '',
    resultQualityText: '',
    resultTargetText: '',
    targetMet: true,
    resultNoticeText: ''
  },

  onUnload() {
    this.pageUnloaded = true
    this.activeJobId = ''
    this.imageLoadId = (this.imageLoadId || 0) + 1

    if (this.data.processing) {
      this.setData({ processing: false })
    }
  },

  chooseImage() {
    if (this.data.processing) {
      wx.showToast({ title: '正在压缩，请稍后再选', icon: 'none' })
      return
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        if (this.pageUnloaded) {
          return
        }

        const file = res.tempFiles && res.tempFiles[0]
        if (!file || !file.tempFilePath) {
          wx.showToast({ title: '未能读取图片', icon: 'none' })
          return
        }
        this.loadImage(file.tempFilePath, file.size)
      },
      fail: (error) => {
        if (this.pageUnloaded) {
          return
        }

        if (error && error.errMsg && error.errMsg.indexOf('cancel') !== -1) {
          return
        }
        wx.showToast({ title: '选择图片失败', icon: 'none' })
      }
    })
  },

  loadImage(path, bytes) {
    const loadId = (this.imageLoadId || 0) + 1
    this.imageLoadId = loadId

    wx.getImageInfo({
      src: path,
      success: (info) => {
        if (this.pageUnloaded || loadId !== this.imageLoadId) {
          return
        }

        const originalBytes = Number(bytes) || 0
        this.setData({
          sourcePath: path,
          originalBytes,
          originalSizeText: formatBytes(originalBytes),
          width: info.width,
          height: info.height,
          dimensionsText: `${info.width} x ${info.height}px`,
          resultPath: '',
          resultBytes: 0,
          resultSizeText: '',
          resultQualityText: '',
          resultTargetText: '',
          targetMet: true,
          resultNoticeText: ''
        })
      },
      fail: () => {
        if (this.pageUnloaded || loadId !== this.imageLoadId) {
          return
        }

        wx.showToast({ title: '图片读取失败', icon: 'none' })
      }
    })
  },

  selectTarget(event) {
    if (this.data.processing) {
      return
    }

    const targetKb = Number(event.currentTarget.dataset.kb)
    if (!Number.isFinite(targetKb)) {
      wx.showToast({ title: '目标大小无效', icon: 'none' })
      return
    }

    this.setData({
      targetKb,
      customKb: '',
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultQualityText: '',
      resultTargetText: '',
      targetMet: true,
      resultNoticeText: ''
    })
  },

  inputCustomKb(event) {
    if (this.data.processing) {
      return
    }

    const rawValue = event.detail.value
    this.setData({
      customKb: rawValue,
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultQualityText: '',
      resultTargetText: '',
      targetMet: true,
      resultNoticeText: ''
    })
  },

  commitCustomKb() {
    if (this.data.processing) {
      return true
    }

    return this.normalizeCustomKb({ showToast: true })
  },

  normalizeCustomKb(options) {
    if (this.data.customKb === '') {
      if (Number.isFinite(Number(this.data.targetKb))) {
        return true
      }

      if (options && options.showToast) {
        wx.showToast({ title: '目标大小无效', icon: 'none' })
      }
      return false
    }

    const targetKb = Number(this.data.customKb)
    if (!Number.isFinite(targetKb)) {
      if (options && options.showToast) {
        wx.showToast({ title: '目标大小无效', icon: 'none' })
      }
      return false
    }

    const normalizedTargetKb = Math.round(clampNumber(targetKb, 10, 5120))
    this.setData({
      targetKb: normalizedTargetKb,
      customKb: String(normalizedTargetKb)
    })
    return true
  },

  compressImage() {
    if (!this.data.sourcePath || this.data.processing) {
      return
    }

    if (!this.normalizeCustomKb({ showToast: true })) {
      return
    }

    if (!this.data.targetKb) {
      wx.showToast({ title: '请先选择目标大小', icon: 'none' })
      return
    }

    this.setData({
      processing: true,
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultQualityText: '',
      resultTargetText: '',
      targetMet: true,
      resultNoticeText: ''
    })

    const job = this.createJobSnapshot()
    this.activeJobId = job.id

    this.exportWithQuality(job, INITIAL_QUALITY)
      .then((path) => this.afterExport(job, path, INITIAL_QUALITY))
      .catch((error) => this.failJob(job, error))
  },

  createJobSnapshot() {
    return {
      id: `${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      sourcePath: this.data.sourcePath,
      originalBytes: this.data.originalBytes,
      width: this.data.width,
      height: this.data.height,
      targetKb: this.data.targetKb
    }
  },

  createCancelError() {
    const error = new Error('压缩任务已取消')
    error.code = CANCEL_ERROR_CODE
    return error
  },

  isCancelError(error) {
    return error && error.code === CANCEL_ERROR_CODE
  },

  isJobActive(job) {
    return !this.pageUnloaded && job && job.id === this.activeJobId
  },

  failJob(job, error) {
    if (this.isCancelError(error) || !this.isJobActive(job)) {
      return
    }

    const message = error && error.message ? error.message : '压缩失败，请重试'
    this.activeJobId = ''
    wx.showToast({ title: message, icon: 'none' })
    this.setData({ processing: false })
  },

  exportWithQuality(job, quality) {
    return new Promise((resolve, reject) => {
      if (!this.isJobActive(job)) {
        reject(this.createCancelError())
        return
      }

      const query = wx.createSelectorQuery()
      query
        .select('#compressCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!this.isJobActive(job)) {
            reject(this.createCancelError())
            return
          }

          const canvas = res && res[0] && res[0].node
          if (!canvas) {
            reject(new Error('画布初始化失败'))
            return
          }

          if (typeof canvas.createImage !== 'function') {
            reject(new Error('当前环境不支持图片压缩'))
            return
          }

          if (typeof canvas.getContext !== 'function') {
            reject(new Error('画布环境不可用'))
            return
          }

          const image = canvas.createImage()
          image.onload = () => {
            if (!this.isJobActive(job)) {
              reject(this.createCancelError())
              return
            }

            try {
              const sourceWidth = job.width || image.width
              const sourceHeight = job.height || image.height

              if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth <= 0 || sourceHeight <= 0) {
                reject(new Error('图片尺寸异常'))
                return
              }

              const scale = Math.min(1, MAX_CANVAS_SIDE / Math.max(sourceWidth, sourceHeight))
              const drawWidth = Math.max(1, Math.round(sourceWidth * scale))
              const drawHeight = Math.max(1, Math.round(sourceHeight * scale))
              const context = canvas.getContext('2d')

              if (!context) {
                reject(new Error('画布环境不可用'))
                return
              }

              canvas.width = drawWidth
              canvas.height = drawHeight
              context.fillStyle = '#ffffff'
              context.fillRect(0, 0, drawWidth, drawHeight)
              context.drawImage(image, 0, 0, drawWidth, drawHeight)

              wx.canvasToTempFilePath({
                canvas,
                fileType: 'jpg',
                quality,
                success: (result) => {
                  if (!this.isJobActive(job)) {
                    reject(this.createCancelError())
                    return
                  }

                  if (result.tempFilePath) {
                    resolve(result.tempFilePath)
                    return
                  }
                  reject(new Error('导出图片失败'))
                },
                fail: () => {
                  reject(this.isJobActive(job) ? new Error('导出图片失败') : this.createCancelError())
                }
              })
            } catch (error) {
              reject(new Error('图片绘制失败'))
            }
          }
          image.onerror = () => {
            reject(this.isJobActive(job) ? new Error('图片绘制失败') : this.createCancelError())
          }
          image.src = job.sourcePath
        })
    })
  },

  afterExport(job, path, quality) {
    if (!this.isJobActive(job)) {
      return Promise.reject(this.createCancelError())
    }

    return new Promise((resolve, reject) => {
      wx.getFileInfo({
        filePath: path,
        success: (info) => {
          if (!this.isJobActive(job)) {
            reject(this.createCancelError())
            return
          }

          const targetBytes = job.targetKb * 1024
          const nextQuality = Math.max(QUALITY_FLOOR, Math.round((quality - QUALITY_STEP) * 100) / 100)

          if (info.size > targetBytes && quality > QUALITY_FLOOR) {
            this.exportWithQuality(job, nextQuality)
              .then((nextPath) => this.afterExport(job, nextPath, nextQuality))
              .then(resolve)
              .catch(reject)
            return
          }

          this.persistResult(job, path)
            .then((savedPath) => {
              this.storeResult(job, savedPath, info.size, quality)
              resolve()
            })
            .catch(reject)
        },
        fail: () => {
          reject(this.isJobActive(job) ? new Error('读取结果失败') : this.createCancelError())
        }
      })
    })
  },

  persistResult(job, path) {
    return new Promise((resolve, reject) => {
      if (!this.isJobActive(job)) {
        reject(this.createCancelError())
        return
      }

      if (typeof wx.saveFile !== 'function') {
        reject(new Error('保存本地文件失败'))
        return
      }

      wx.saveFile({
        tempFilePath: path,
        success: (res) => {
          if (!this.isJobActive(job)) {
            reject(this.createCancelError())
            return
          }

          if (res.savedFilePath) {
            resolve(res.savedFilePath)
            return
          }
          reject(new Error('保存本地文件失败'))
        },
        fail: () => {
          reject(this.isJobActive(job) ? new Error('保存本地文件失败') : this.createCancelError())
        }
      })
    })
  },

  storeResult(job, path, bytes, quality) {
    if (!this.isJobActive(job)) {
      return
    }

    this.activeJobId = ''
    const targetMet = bytes <= job.targetKb * 1024
    const qualityPercent = Math.round(quality * 100)
    this.setData({
      processing: false,
      resultPath: path,
      resultBytes: bytes,
      resultSizeText: formatBytes(bytes),
      resultQualityText: `${qualityPercent}%`,
      resultTargetText: `${job.targetKb}KB`,
      targetMet,
      resultNoticeText: targetMet ? '' : TARGET_MISS_NOTICE
    })

    const recordId = buildId('compress')
    addRecord({
      id: recordId,
      type: 'compress',
      title: '压缩图片',
      sourcePath: job.sourcePath,
      resultPath: path,
      originalBytes: job.originalBytes,
      resultBytes: bytes,
      width: job.width,
      height: job.height,
      meta: {
        targetKb: job.targetKb,
        targetMet,
        quality: qualityPercent
      }
    })

    this.warnIfRecordMissing(recordId)
  },

  warnIfRecordMissing(recordId) {
    if (!readRecords().some(record => record.id === recordId)) {
      wx.showToast({ title: '记录保存失败', icon: 'none' })
    }
  },

  saveResult() {
    if (!this.data.resultPath) {
      return
    }

    wx.saveImageToPhotosAlbum({
      filePath: this.data.resultPath,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' })
      },
      fail: () => {
        wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
      }
    })
  }
})
