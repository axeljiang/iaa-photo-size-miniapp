const compressionTargets = [
  { label: '20KB', kb: 20 },
  { label: '50KB', kb: 50 },
  { label: '100KB', kb: 100 },
  { label: '200KB', kb: 200 },
  { label: '500KB', kb: 500 }
]

const sizeTemplates = [
  { id: 'one-inch', name: '一寸', width: 295, height: 413, note: '常用报名照尺寸' },
  { id: 'small-one-inch', name: '小一寸', width: 260, height: 378, note: '常用证照尺寸模板' },
  { id: 'two-inch', name: '二寸', width: 413, height: 579, note: '常用证照尺寸模板' },
  { id: 'small-two-inch', name: '小二寸', width: 413, height: 531, note: '常用证照尺寸模板' },
  { id: 'id-card', name: '身份证', width: 358, height: 441, note: '仅提供像素模板' },
  { id: 'xuexin', name: '学信网', width: 480, height: 640, note: '仅提供像素模板' },
  { id: 'driver-license', name: '驾驶证', width: 260, height: 378, note: '仅提供像素模板' },
  { id: 'social-security', name: '社保证', width: 358, height: 441, note: '仅提供像素模板' }
]

const faqItems = [
  {
    question: '照片怎么改KB？',
    answer: '在首页选择“压缩图片”，选择目标大小后生成新图片。主界面使用“压缩图片”表述，“改KB”只是常见搜索说法。'
  },
  {
    question: '图片太大传不上怎么办？',
    answer: '先选择 200KB 或 500KB 目标大小。如果仍不满足系统要求，再逐步降低目标大小。'
  },
  {
    question: '常用证件照规格是不是完整证件照服务？',
    answer: '不是。这里仅提供像素尺寸模板，不做人脸检测、审核、换装、冲印或订单服务。'
  },
  {
    question: '图片会上传到服务器吗？',
    answer: 'v0.1 优先在本地处理，不登录，不采集手机号，不主动上传照片。'
  }
]

function findTemplateById(id) {
  return sizeTemplates.find(item => item.id === id) || null
}

module.exports = {
  compressionTargets,
  sizeTemplates,
  faqItems,
  findTemplateById
}
