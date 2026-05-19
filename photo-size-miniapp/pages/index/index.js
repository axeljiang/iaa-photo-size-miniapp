const { sizeTemplates } = require('../../utils/presets')

Page({
  data: {
    templates: sizeTemplates.slice(0, 8),
    tools: [
      {
        id: 'compress',
        title: '压缩图片',
        desc: '压缩到指定大小',
        url: '/pages/compress/compress'
      },
      {
        id: 'resize',
        title: '修改尺寸',
        desc: '按像素和常用规格调整',
        url: '/pages/resize/resize'
      },
      {
        id: 'pdf',
        title: '图片转PDF',
        desc: '多图合成一个PDF',
        url: '/pages/pdf/pdf'
      }
    ]
  },

  goTool(event) {
    const url = event.currentTarget.dataset.url
    this.safeNavigate(url)
  },

  safeNavigate(url) {
    if (!url) {
      wx.showToast({ title: '入口暂不可用', icon: 'none' })
      return
    }

    wx.navigateTo({
      url,
      fail: () => wx.showToast({ title: '打开失败，请稍后重试', icon: 'none' })
    })
  },

  chooseTool() {
    const routes = [
      '/pages/compress/compress',
      '/pages/resize/resize',
      '/pages/pdf/pdf'
    ]

    wx.showActionSheet({
      itemList: ['压缩图片', '修改尺寸', '图片转PDF'],
      success: (res) => {
        const url = routes[res.tapIndex]
        this.safeNavigate(url)
      }
    })
  },

  useTemplate(event) {
    const id = event.currentTarget.dataset.id
    this.safeNavigate(`/pages/resize/resize?template=${encodeURIComponent(id)}`)
  }
})
