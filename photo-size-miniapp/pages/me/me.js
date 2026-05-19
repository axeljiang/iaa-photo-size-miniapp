const { faqItems } = require('../../utils/presets')
const { RECORDS_KEY } = require('../../utils/records')

Page({
  data: {
    faqItems
  },

  onShareAppMessage() {
    return {
      title: '照片改大小：压缩图片、修改尺寸、图片转PDF',
      path: '/pages/index/index'
    }
  },

  clearCache() {
    wx.showModal({
      title: '清理本地记录',
      content: '会清空小程序内的最近处理记录，不会删除已保存到相册或已生成的本地文件。',
      confirmText: '清理',
      confirmColor: '#dc2626',
      success: (res) => {
        if (!res.confirm) {
          return
        }

        if (!this.clearLocalRecords()) {
          wx.showToast({ title: '清理失败', icon: 'none' })
          return
        }

        wx.showToast({ title: '已清理', icon: 'success' })
      }
    })
  },

  clearLocalRecords() {
    try {
      wx.setStorageSync(RECORDS_KEY, [])
      const records = wx.getStorageSync(RECORDS_KEY)
      return Array.isArray(records) && records.length === 0
    } catch (error) {
      return false
    }
  }
})
