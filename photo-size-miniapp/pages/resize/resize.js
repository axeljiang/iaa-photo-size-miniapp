const { sizeTemplates, findTemplateById } = require('../../utils/presets')
const { formatBytes, clampNumber, buildId } = require('../../utils/util')
const { addRecord, readRecords } = require('../../utils/records')

const MIN_SIZE = 1
const MAX_SIZE = 4096
const CANCEL_ERROR_CODE = 'RESIZE_CANCELLED'

function toDimension(value) {
  const number = Number(value)

  if (!Number.isFinite(number) || number <= 0) {
    return 0
  }
  return Math.round(clampNumber(number, MIN_SIZE, MAX_SIZE))
}

Page({
  data: {
    templates: sizeTemplates,
    selectedTemplateId: '',
    selectedTemplateName: '',
    sourcePath: '',
    originalBytes: 0,
    originalSizeText: '',
    originalWidth: 0,
    originalHeight: 0,
    originalDimensionsText: '',
    targetWidth: '',
    targetHeight: '',
    keepRatio: true,
    processing: false,
    resultPath: '',
    resultBytes: 0,
    resultSizeText: '',
    resultDimensionsText: ''
  },

  onLoad(options) {
    const template = options && options.template ? findTemplateById(options.template) : null

    if (template) {
      this.applyTemplate(template)
    }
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
      wx.showToast({ title: '正在生成，请稍后再选', icon: 'none' })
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
        const originalWidth = Number(info.width) || 0
        const originalHeight = Number(info.height) || 0
        const update = {
          sourcePath: path,
          originalBytes,
          originalSizeText: formatBytes(originalBytes),
          originalWidth,
          originalHeight,
          originalDimensionsText: `${originalWidth} x ${originalHeight}px`,
          resultPath: '',
          resultBytes: 0,
          resultSizeText: '',
          resultDimensionsText: ''
        }

        if (!this.data.targetWidth && !this.data.targetHeight && originalWidth && originalHeight) {
          update.targetWidth = originalWidth
          update.targetHeight = originalHeight
        }

        this.setData(update)
      },
      fail: () => {
        if (this.pageUnloaded || loadId !== this.imageLoadId) {
          return
        }

        wx.showToast({ title: '图片读取失败', icon: 'none' })
      }
    })
  },

  selectTemplate(event) {
    if (this.data.processing) {
      return
    }

    const template = findTemplateById(event.currentTarget.dataset.id)
    if (!template) {
      wx.showToast({ title: '尺寸模板无效', icon: 'none' })
      return
    }
    this.applyTemplate(template)
  },

  applyTemplate(template) {
    this.setData({
      selectedTemplateId: template.id,
      selectedTemplateName: template.name,
      targetWidth: template.width,
      targetHeight: template.height,
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultDimensionsText: ''
    })
  },

  inputWidth(event) {
    if (this.data.processing) {
      return
    }

    const targetWidth = toDimension(event.detail.value)
    const update = {
      targetWidth: targetWidth || '',
      selectedTemplateId: '',
      selectedTemplateName: '',
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultDimensionsText: ''
    }

    if (targetWidth && this.data.keepRatio && this.data.originalWidth > 0 && this.data.originalHeight > 0) {
      update.targetHeight = toDimension(targetWidth * this.data.originalHeight / this.data.originalWidth)
    }

    this.setData(update)
  },

  inputHeight(event) {
    if (this.data.processing) {
      return
    }

    const targetHeight = toDimension(event.detail.value)
    const update = {
      targetHeight: targetHeight || '',
      selectedTemplateId: '',
      selectedTemplateName: '',
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultDimensionsText: ''
    }

    if (targetHeight && this.data.keepRatio && this.data.originalWidth > 0 && this.data.originalHeight > 0) {
      update.targetWidth = toDimension(targetHeight * this.data.originalWidth / this.data.originalHeight)
    }

    this.setData(update)
  },

  toggleKeepRatio(event) {
    if (this.data.processing) {
      return
    }

    this.setData({ keepRatio: !!event.detail.value })
  },

  resizeImage() {
    if (!this.data.sourcePath || this.data.processing) {
      return
    }

    const targetWidth = toDimension(this.data.targetWidth)
    const targetHeight = toDimension(this.data.targetHeight)
    if (!targetWidth || !targetHeight) {
      wx.showToast({ title: '请输入有效尺寸', icon: 'none' })
      return
    }

    this.setData({
      processing: true,
      resultPath: '',
      resultBytes: 0,
      resultSizeText: '',
      resultDimensionsText: ''
    })

    const job = this.createJobSnapshot(targetWidth, targetHeight)
    this.activeJobId = job.id

    this.exportResize(job)
      .then((path) => this.afterExport(job, path))
      .catch((error) => this.failJob(job, error))
  },

  createJobSnapshot(targetWidth, targetHeight) {
    return {
      id: `${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      sourcePath: this.data.sourcePath,
      originalBytes: this.data.originalBytes,
      originalWidth: this.data.originalWidth,
      originalHeight: this.data.originalHeight,
      targetWidth,
      targetHeight,
      selectedTemplateId: this.data.selectedTemplateId,
      selectedTemplateName: this.data.selectedTemplateName
    }
  },

  createCancelError() {
    const error = new Error('修改尺寸任务已取消')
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

    const message = error && error.message ? error.message : '生成失败，请重试'
    this.activeJobId = ''
    wx.showToast({ title: message, icon: 'none' })
    this.setData({ processing: false })
  },

  exportResize(job) {
    return new Promise((resolve, reject) => {
      if (!this.isJobActive(job)) {
        reject(this.createCancelError())
        return
      }

      const query = wx.createSelectorQuery()
      query
        .select('#resizeCanvas')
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
            reject(new Error('当前环境不支持图片生成'))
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
              if (!Number.isFinite(job.targetWidth) || !Number.isFinite(job.targetHeight) || job.targetWidth <= 0 || job.targetHeight <= 0) {
                reject(new Error('目标尺寸无效'))
                return
              }

              const context = canvas.getContext('2d')
              if (!context) {
                reject(new Error('画布环境不可用'))
                return
              }

              canvas.width = job.targetWidth
              canvas.height = job.targetHeight
              context.fillStyle = '#ffffff'
              context.fillRect(0, 0, job.targetWidth, job.targetHeight)
              context.drawImage(image, 0, 0, job.targetWidth, job.targetHeight)

              wx.canvasToTempFilePath({
                canvas,
                fileType: 'jpg',
                quality: 0.92,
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

  afterExport(job, path) {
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

          this.persistResult(job, path)
            .then((savedPath) => {
              this.storeResult(job, savedPath, info.size)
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

  storeResult(job, path, bytes) {
    if (!this.isJobActive(job)) {
      return
    }

    this.activeJobId = ''
    this.setData({
      processing: false,
      resultPath: path,
      resultBytes: bytes,
      resultSizeText: formatBytes(bytes),
      resultDimensionsText: `${job.targetWidth} x ${job.targetHeight}px`
    })

    const meta = {
      originalWidth: job.originalWidth,
      originalHeight: job.originalHeight
    }

    if (job.selectedTemplateId) {
      meta.templateId = job.selectedTemplateId
      meta.templateName = job.selectedTemplateName
    }

    const recordId = buildId('resize')
    addRecord({
      id: recordId,
      type: 'resize',
      title: '修改尺寸',
      sourcePath: job.sourcePath,
      resultPath: path,
      originalBytes: job.originalBytes,
      resultBytes: bytes,
      width: job.targetWidth,
      height: job.targetHeight,
      meta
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
