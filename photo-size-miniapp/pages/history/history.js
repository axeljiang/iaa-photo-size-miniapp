const {
  readRecords,
  deleteRecord,
  clearStoredRecords
} = require('../../utils/records')
const { formatBytes, formatDateTime } = require('../../utils/util')

Page({
  data: {
    records: []
  },

  onShow() {
    this.refreshRecords()
  },

  refreshRecords() {
    this.setData({ records: this.formatRecords(readRecords()) })
  },

  formatRecords(records) {
    return records.map(record => Object.assign({}, record, {
      timeText: formatDateTime(new Date(record.createdAt)),
      sizeText: record.resultBytes ? `结果 ${formatBytes(record.resultBytes)}` : '',
      detailText: this.buildDetailText(record)
    }))
  },

  buildDetailText(record) {
    if (record.type === 'pdf' && record.meta && record.meta.pageCount) {
      return `${record.meta.pageCount} 页 PDF`
    }

    if (record.width && record.height) {
      return `${record.width} x ${record.height}px`
    }

    return '本地处理结果'
  },

  openRecord(event) {
    const path = event.currentTarget.dataset.path
    const type = event.currentTarget.dataset.type

    if (!path) {
      wx.showToast({ title: '文件不存在', icon: 'none' })
      return
    }

    if (type === 'pdf') {
      wx.openDocument({
        filePath: path,
        fileType: 'pdf',
        fail: () => wx.showToast({ title: '打开失败', icon: 'none' })
      })
      return
    }

    wx.previewImage({
      urls: [path],
      current: path,
      fail: () => wx.showToast({ title: '预览失败', icon: 'none' })
    })
  },

  deleteOne(event) {
    const id = event.currentTarget.dataset.id
    if (!id) {
      return
    }

    deleteRecord(id)
    const records = readRecords()
    this.setData({ records: this.formatRecords(records) })

    if (records.some(record => record.id === id)) {
      wx.showToast({ title: '记录更新失败', icon: 'none' })
    }
  },

  clearAll() {
    wx.showModal({
      title: '清空记录',
      content: '只会清空本地处理记录，不会删除已保存到相册或已生成的本地文件。',
      confirmText: '清空',
      confirmColor: '#dc2626',
      success: (res) => {
        if (res.confirm) {
          clearStoredRecords()
          const records = readRecords()
          this.setData({ records: this.formatRecords(records) })

          if (records.length) {
            wx.showToast({ title: '记录更新失败', icon: 'none' })
          }
        }
      }
    })
  }
})
