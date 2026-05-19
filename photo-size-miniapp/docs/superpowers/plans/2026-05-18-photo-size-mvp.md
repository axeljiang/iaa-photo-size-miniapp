# 照片改大小 MVP v0.1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the v0.1 WeChat mini program for local-first image compression, image resizing with common size templates, multi-image PDF generation, local history, and basic help/privacy surfaces.

**Architecture:** Keep the app native WeChat Mini Program JavaScript with focused pages and small shared utilities. Pure data and formatting logic lives in `utils/` and is covered by Node `assert` tests; WeChat-only image/PDF flows are verified in WeChat DevTools with deterministic manual cases.

**Tech Stack:** Native WeChat Mini Program, JavaScript, WXML, WXSS, local storage, Canvas 2D, WeChat file system APIs, Node built-in `assert` for pure utility tests.

---

## Scope Notes

This plan implements the approved v0.1 spec:

- Main wording uses “压缩图片” and “压缩到指定大小”; “改KB” appears only in FAQ/help copy.
- Common ID-photo dimensions are templates inside “修改尺寸”, not a full ID-photo service.
- 图片转PDF only combines multiple images into one PDF.
- 换底色 is not exposed in the home page and is not implemented in v0.1.
- The app does not log in, collect phone numbers, use cloud development, or upload images to a server.

The current directory is not a git repository. Commit steps below should be executed only if a git repository is initialized before implementation. If `git status --short` returns `fatal: not a git repository`, skip the commit step and record the changed files in the implementation summary.

## File Structure

Create and modify these files:

- Modify: `app.js`  
  Remove default logs/login behavior and keep only app metadata.
- Modify: `app.json`  
  Register production pages and tab bar: 首页、记录、我的.
- Modify: `app.wxss`  
  Replace template styles with shared page, button, card, text, and form styles.
- Delete during Task 11 after `app.json` no longer references them: `pages/logs/*`  
  The default logs page is not part of the product.
- Modify: `pages/index/index.js`
- Modify: `pages/index/index.wxml`
- Modify: `pages/index/index.wxss`
- Modify: `pages/index/index.json`  
  Product home, tool entry points, privacy copy, ad placeholder.
- Create: `pages/compress/compress.js`
- Create: `pages/compress/compress.wxml`
- Create: `pages/compress/compress.wxss`
- Create: `pages/compress/compress.json`  
  Single-image compression flow.
- Create: `pages/resize/resize.js`
- Create: `pages/resize/resize.wxml`
- Create: `pages/resize/resize.wxss`
- Create: `pages/resize/resize.json`  
  Single-image resizing flow with common templates.
- Create: `pages/pdf/pdf.js`
- Create: `pages/pdf/pdf.wxml`
- Create: `pages/pdf/pdf.wxss`
- Create: `pages/pdf/pdf.json`  
  Multi-image ordering and PDF generation flow.
- Create: `pages/history/history.js`
- Create: `pages/history/history.wxml`
- Create: `pages/history/history.wxss`
- Create: `pages/history/history.json`  
  Local recent records and cache clearing.
- Create: `pages/me/me.js`
- Create: `pages/me/me.wxml`
- Create: `pages/me/me.wxss`
- Create: `pages/me/me.json`  
  Privacy, FAQ, feedback, share, clear cache, version info.
- Replace: `utils/util.js`  
  Keep generic formatting helpers used by pages and tests.
- Create: `utils/presets.js`  
  Compression target presets, size templates, FAQ entries.
- Create: `utils/records.js`  
  Local history API with a 10-record cap.
- Create: `utils/pdf.js`  
  Minimal PDF writer that embeds JPEG images produced by Canvas.
- Create: `tests/util.test.js`
- Create: `tests/presets.test.js`
- Create: `tests/records.test.js`
- Create: `tests/pdf.test.js`

## Shared Design Decisions

- Use `wx.chooseMedia` for image selection.
- Convert output images through Canvas so compression, resize, and PDF inputs are normalized.
- Use local storage key `photo_size_records_v1`.
- Use at most 10 records.
- Store result file paths locally only.
- Limit PDF images to 9 in v0.1.
- Show ad placeholders as normal UI containers until real ad unit IDs are available.
- Do not call `wx.login`.

---

### Task 1: App Shell And Routing

**Files:**
- Modify: `app.js`
- Modify: `app.json`
- Modify: `app.wxss`
- Modify: `pages/index/index.json`
- Delete from routing: `pages/logs/logs`

- [ ] **Step 1: Run baseline file listing**

Run:

```bash
rg --files
```

Expected output includes:

```text
app.js
app.json
app.wxss
pages/index/index.js
pages/logs/logs.js
utils/util.js
```

- [ ] **Step 2: Replace `app.js`**

Replace `app.js` with:

```js
App({
  globalData: {
    appName: '照片改大小',
    version: '0.1.0'
  }
})
```

- [ ] **Step 3: Replace `app.json`**

Replace `app.json` with:

```json
{
  "pages": [
    "pages/index/index",
    "pages/compress/compress",
    "pages/resize/resize",
    "pages/pdf/pdf",
    "pages/history/history",
    "pages/me/me"
  ],
  "window": {
    "navigationBarTextStyle": "black",
    "navigationBarTitleText": "照片改大小",
    "navigationBarBackgroundColor": "#ffffff",
    "backgroundColor": "#f6f7fb"
  },
  "tabBar": {
    "color": "#71717a",
    "selectedColor": "#2563eb",
    "backgroundColor": "#ffffff",
    "borderStyle": "black",
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页"
      },
      {
        "pagePath": "pages/history/history",
        "text": "记录"
      },
      {
        "pagePath": "pages/me/me",
        "text": "我的"
      }
    ]
  },
  "style": "v2",
  "componentFramework": "glass-easel",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
```

- [ ] **Step 4: Replace `app.wxss`**

Replace `app.wxss` with:

```css
page {
  min-height: 100vh;
  background: #f6f7fb;
  color: #151922;
  font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, Arial, sans-serif;
}

.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 28rpx 28rpx 48rpx;
}

.section {
  margin-top: 28rpx;
}

.card {
  border-radius: 8rpx;
  background: #ffffff;
  box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.06);
}

.primary-button {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 96rpx;
  border-radius: 8rpx;
  background: #2563eb;
  color: #ffffff;
  font-size: 34rpx;
  font-weight: 600;
}

.secondary-button {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80rpx;
  border-radius: 8rpx;
  background: #eef4ff;
  color: #1d4ed8;
  font-size: 30rpx;
  font-weight: 600;
}

.muted {
  color: #6b7280;
}

.tiny {
  font-size: 24rpx;
  line-height: 1.5;
}

.ad-slot {
  min-height: 120rpx;
  border-radius: 8rpx;
  background: #edf2f7;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
}
```

- [ ] **Step 5: Replace `pages/index/index.json`**

Replace `pages/index/index.json` with:

```json
{
  "navigationBarTitleText": "照片改大小"
}
```

- [ ] **Step 6: Run JSON validation**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('app.json','utf8')); JSON.parse(require('fs').readFileSync('pages/index/index.json','utf8')); console.log('json ok')"
```

Expected:

```text
json ok
```

- [ ] **Step 7: Commit if git is available**

Run:

```bash
git status --short
```

Expected in the current workspace:

```text
fatal: not a git repository (or any of the parent directories): .git
```

If this project has been initialized as a git repository before execution, run:

```bash
git add app.js app.json app.wxss pages/index/index.json
git commit -m "chore: set up miniapp shell"
```

---

### Task 2: Shared Utilities And Tests

**Files:**
- Replace: `utils/util.js`
- Create: `utils/presets.js`
- Create: `tests/util.test.js`
- Create: `tests/presets.test.js`

- [ ] **Step 1: Create failing tests for generic utilities**

Create `tests/util.test.js`:

```js
const assert = require('assert')
const { formatBytes, formatDateTime, clampNumber, buildId } = require('../utils/util')

assert.strictEqual(formatBytes(0), '0KB')
assert.strictEqual(formatBytes(1024), '1KB')
assert.strictEqual(formatBytes(1536), '1.5KB')
assert.strictEqual(formatBytes(1048576), '1MB')
assert.strictEqual(clampNumber(3, 10, 20), 10)
assert.strictEqual(clampNumber(30, 10, 20), 20)
assert.strictEqual(clampNumber(15, 10, 20), 15)
assert.strictEqual(formatDateTime(new Date('2026-05-18T12:03:04+08:00')), '2026/05/18 12:03')
assert.ok(buildId('compress').startsWith('compress_'))

console.log('util tests passed')
```

- [ ] **Step 2: Create failing tests for presets**

Create `tests/presets.test.js`:

```js
const assert = require('assert')
const {
  compressionTargets,
  sizeTemplates,
  faqItems,
  findTemplateById
} = require('../utils/presets')

assert.deepStrictEqual(compressionTargets.map(item => item.kb), [20, 50, 100, 200, 500])
assert.strictEqual(compressionTargets[0].label, '20KB')
assert.strictEqual(findTemplateById('one-inch').width, 295)
assert.strictEqual(findTemplateById('xuexin').height, 640)
assert.strictEqual(findTemplateById('missing'), null)
assert.ok(sizeTemplates.every(item => item.width > 0 && item.height > 0))
assert.ok(faqItems.some(item => item.question.includes('改KB')))

console.log('preset tests passed')
```

- [ ] **Step 3: Run tests to verify they fail**

Run:

```bash
node tests/util.test.js
```

Expected failure:

```text
TypeError: formatBytes is not a function
```

Run:

```bash
node tests/presets.test.js
```

Expected failure:

```text
Error: Cannot find module '../utils/presets'
```

- [ ] **Step 4: Replace `utils/util.js`**

Replace `utils/util.js`:

```js
function padNumber(value) {
  const text = String(value)
  return text.length === 1 ? `0${text}` : text
}

function formatDateTime(date) {
  const year = date.getFullYear()
  const month = padNumber(date.getMonth() + 1)
  const day = padNumber(date.getDate())
  const hour = padNumber(date.getHours())
  const minute = padNumber(date.getMinutes())
  return `${year}/${month}/${day} ${hour}:${minute}`
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) {
    return '0KB'
  }

  if (bytes >= 1024 * 1024) {
    const mb = bytes / 1024 / 1024
    return `${trimNumber(mb)}MB`
  }

  const kb = bytes / 1024
  return `${trimNumber(kb)}KB`
}

function trimNumber(value) {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

function clampNumber(value, min, max) {
  return Math.min(Math.max(Number(value) || 0, min), max)
}

function buildId(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`
}

module.exports = {
  formatBytes,
  formatDateTime,
  clampNumber,
  buildId
}
```

- [ ] **Step 5: Create `utils/presets.js`**

Create `utils/presets.js`:

```js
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
```

- [ ] **Step 6: Run tests to verify they pass**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
```

Expected:

```text
util tests passed
preset tests passed
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add utils/util.js utils/presets.js tests/util.test.js tests/presets.test.js
git commit -m "test: add shared utility coverage"
```

---

### Task 3: Local Records API

**Files:**
- Create: `utils/records.js`
- Create: `tests/records.test.js`

- [ ] **Step 1: Create failing records tests**

Create `tests/records.test.js`:

```js
const assert = require('assert')
const {
  RECORDS_KEY,
  normalizeRecord,
  prependRecord,
  removeRecord,
  clearRecords
} = require('../utils/records')

assert.strictEqual(RECORDS_KEY, 'photo_size_records_v1')

const first = normalizeRecord({
  id: 'a',
  type: 'compress',
  title: '压缩图片',
  sourcePath: '/tmp/a.jpg',
  resultPath: '/tmp/b.jpg',
  originalBytes: 200000,
  resultBytes: 100000,
  createdAt: 1760000000000
})

assert.strictEqual(first.title, '压缩图片')
assert.strictEqual(first.resultBytes, 100000)

const eleven = Array.from({ length: 11 }).map((_, index) => normalizeRecord({
  id: `id-${index}`,
  type: 'resize',
  title: `record-${index}`,
  sourcePath: `/tmp/${index}.jpg`,
  resultPath: `/tmp/${index}-out.jpg`,
  createdAt: index
}))

const capped = eleven.reduce((records, record) => prependRecord(records, record), [])
assert.strictEqual(capped.length, 10)
assert.strictEqual(capped[0].id, 'id-10')
assert.strictEqual(capped[9].id, 'id-1')
assert.strictEqual(removeRecord(capped, 'id-5').some(item => item.id === 'id-5'), false)
assert.deepStrictEqual(clearRecords(), [])

console.log('records tests passed')
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node tests/records.test.js
```

Expected:

```text
Error: Cannot find module '../utils/records'
```

- [ ] **Step 3: Create `utils/records.js`**

Create `utils/records.js`:

```js
const { buildId } = require('./util')

const RECORDS_KEY = 'photo_size_records_v1'
const MAX_RECORDS = 10

function normalizeRecord(input) {
  return {
    id: input.id || buildId(input.type || 'record'),
    type: input.type || 'unknown',
    title: input.title || '处理记录',
    sourcePath: input.sourcePath || '',
    resultPath: input.resultPath || '',
    originalBytes: input.originalBytes || 0,
    resultBytes: input.resultBytes || 0,
    width: input.width || 0,
    height: input.height || 0,
    createdAt: input.createdAt || Date.now()
  }
}

function prependRecord(records, record) {
  return [normalizeRecord(record)].concat(records || []).slice(0, MAX_RECORDS)
}

function removeRecord(records, id) {
  return (records || []).filter(record => record.id !== id)
}

function clearRecords() {
  return []
}

function readRecords() {
  if (typeof wx === 'undefined') {
    return []
  }

  return wx.getStorageSync(RECORDS_KEY) || []
}

function saveRecords(records) {
  if (typeof wx !== 'undefined') {
    wx.setStorageSync(RECORDS_KEY, records || [])
  }
  return records || []
}

function addRecord(record) {
  const records = prependRecord(readRecords(), record)
  return saveRecords(records)
}

function deleteRecord(id) {
  const records = removeRecord(readRecords(), id)
  return saveRecords(records)
}

function clearStoredRecords() {
  return saveRecords(clearRecords())
}

module.exports = {
  RECORDS_KEY,
  MAX_RECORDS,
  normalizeRecord,
  prependRecord,
  removeRecord,
  clearRecords,
  readRecords,
  saveRecords,
  addRecord,
  deleteRecord,
  clearStoredRecords
}
```

- [ ] **Step 4: Run records tests**

Run:

```bash
node tests/records.test.js
```

Expected:

```text
records tests passed
```

- [ ] **Step 5: Commit if git is available**

If `git status --short` works, run:

```bash
git add utils/records.js tests/records.test.js
git commit -m "test: add local records model"
```

---

### Task 4: Home Page

**Files:**
- Modify: `pages/index/index.js`
- Modify: `pages/index/index.wxml`
- Modify: `pages/index/index.wxss`

- [ ] **Step 1: Replace `pages/index/index.js`**

Replace `pages/index/index.js`:

```js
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
    wx.navigateTo({ url })
  },

  startWithImage() {
    wx.showActionSheet({
      itemList: ['压缩图片', '修改尺寸'],
      success: (res) => {
        const url = res.tapIndex === 0 ? '/pages/compress/compress' : '/pages/resize/resize'
        wx.navigateTo({ url })
      }
    })
  },

  useTemplate(event) {
    const id = event.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/resize/resize?template=${id}`
    })
  }
})
```

- [ ] **Step 2: Replace `pages/index/index.wxml`**

Replace `pages/index/index.wxml`:

```xml
<scroll-view class="page home" scroll-y type="list">
  <view class="hero">
    <view class="hero-title">照片改大小</view>
    <view class="hero-subtitle">报名、求职、考试上传前，快速压缩图片、修改尺寸、多图合成PDF</view>
    <view class="privacy-line">优先本地处理，不登录，不采集手机号</view>
  </view>

  <button class="primary-button start-button" bindtap="startWithImage">选择图片开始处理</button>

  <view class="section tool-grid">
    <view
      class="tool-card card"
      wx:for="{{tools}}"
      wx:key="id"
      data-url="{{item.url}}"
      bindtap="goTool"
    >
      <view class="tool-title">{{item.title}}</view>
      <view class="tool-desc">{{item.desc}}</view>
    </view>
  </view>

  <view class="section">
    <view class="section-title">常用尺寸模板</view>
    <view class="template-grid">
      <view
        class="template-card card"
        wx:for="{{templates}}"
        wx:key="id"
        data-id="{{item.id}}"
        bindtap="useTemplate"
      >
        <view class="template-name">{{item.name}}</view>
        <view class="template-size">{{item.width}}x{{item.height}}px</view>
      </view>
    </view>
    <view class="tiny muted template-note">仅作为修改尺寸模板，不提供证件照审核、换装、冲印或订单服务。</view>
  </view>

  <view class="section ad-slot">广告位预留</view>
</scroll-view>
```

- [ ] **Step 3: Replace `pages/index/index.wxss`**

Replace `pages/index/index.wxss`:

```css
.home {
  box-sizing: border-box;
}

.hero {
  padding: 36rpx 4rpx 12rpx;
}

.hero-title {
  font-size: 48rpx;
  line-height: 1.2;
  font-weight: 700;
}

.hero-subtitle {
  margin-top: 16rpx;
  max-width: 640rpx;
  color: #4b5563;
  font-size: 28rpx;
  line-height: 1.55;
}

.privacy-line {
  margin-top: 18rpx;
  color: #15803d;
  font-size: 24rpx;
}

.start-button {
  margin-top: 28rpx;
}

.tool-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18rpx;
}

.tool-card {
  padding: 28rpx;
}

.tool-title {
  font-size: 34rpx;
  font-weight: 700;
}

.tool-desc {
  margin-top: 8rpx;
  color: #6b7280;
  font-size: 26rpx;
}

.section-title {
  margin-bottom: 16rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.template-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.template-card {
  min-height: 132rpx;
  padding: 22rpx;
  box-sizing: border-box;
}

.template-name {
  font-size: 30rpx;
  font-weight: 600;
}

.template-size {
  margin-top: 10rpx;
  color: #6b7280;
  font-size: 24rpx;
}

.template-note {
  margin-top: 16rpx;
}
```

- [ ] **Step 4: Run pure tests after page change**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
```

- [ ] **Step 5: Verify in WeChat DevTools**

Open the project in WeChat DevTools and verify:

```text
首页标题显示“照片改大小”
首屏文案不包含“改KB”
三个工具入口为“压缩图片”“修改尺寸”“图片转PDF”
常用尺寸模板出现在“修改尺寸”语境下
首页没有“换底色”
首页广告位在主工具入口之后
```

- [ ] **Step 6: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/index/index.js pages/index/index.wxml pages/index/index.wxss
git commit -m "feat: build product home page"
```

---

### Task 5: Compression Page

**Files:**
- Create: `pages/compress/compress.js`
- Create: `pages/compress/compress.wxml`
- Create: `pages/compress/compress.wxss`
- Create: `pages/compress/compress.json`
- Modify: `utils/records.js`

- [ ] **Step 1: Create `pages/compress/compress.json`**

Create `pages/compress/compress.json`:

```json
{
  "navigationBarTitleText": "压缩图片"
}
```

- [ ] **Step 2: Create `pages/compress/compress.wxml`**

Create `pages/compress/compress.wxml`:

```xml
<scroll-view class="page compress-page" scroll-y type="list">
  <view class="card upload-card" bindtap="chooseImage" wx:if="{{!imagePath}}">
    <view class="upload-title">选择图片</view>
    <view class="upload-desc">支持从相册选择单张图片，优先本地处理</view>
  </view>

  <view wx:if="{{imagePath}}" class="card preview-card">
    <image class="preview-image" src="{{imagePath}}" mode="aspectFit"></image>
    <view class="info-row">原图：{{sourceText}}</view>
    <view class="info-row">尺寸：{{imageWidth}}x{{imageHeight}}px</view>
  </view>

  <view class="section">
    <view class="section-title">压缩到指定大小</view>
    <view class="target-grid">
      <view
        wx:for="{{targets}}"
        wx:key="kb"
        class="target-pill {{targetKb === item.kb ? 'target-pill-active' : ''}}"
        data-kb="{{item.kb}}"
        bindtap="selectTarget"
      >
        {{item.label}}
      </view>
    </view>
    <view class="custom-row card">
      <text>自定义</text>
      <input class="custom-input" type="number" value="{{customKb}}" bindinput="inputCustomKb" placeholder="例如 300" />
      <text>KB</text>
    </view>
  </view>

  <view class="section tiny muted">目标过小会影响清晰度。PNG 透明图导出为 JPG 时，透明区域可能变成白底。</view>

  <button class="primary-button section" bindtap="compressImage" disabled="{{!imagePath || isWorking}}">
    {{isWorking ? '处理中...' : '开始压缩'}}
  </button>

  <view wx:if="{{resultPath}}" class="section card result-card">
    <view class="result-title">压缩完成</view>
    <view class="info-row">结果：{{resultText}}</view>
    <image class="preview-image" src="{{resultPath}}" mode="aspectFit"></image>
    <button class="secondary-button" bindtap="saveResult">保存图片</button>
  </view>

  <view class="section card faq-card">
    <view class="faq-title">常见问题</view>
    <view class="tiny muted">照片怎么改KB？在这里选择目标大小即可，主功能名称为“压缩图片”。</view>
  </view>

  <canvas class="work-canvas" type="2d" id="compressCanvas"></canvas>
  <view class="section ad-slot">广告位预留</view>
</scroll-view>
```

- [ ] **Step 3: Create `pages/compress/compress.wxss`**

Create `pages/compress/compress.wxss`:

```css
.upload-card {
  min-height: 280rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #bfdbfe;
}

.upload-title {
  color: #1d4ed8;
  font-size: 36rpx;
  font-weight: 700;
}

.upload-desc {
  margin-top: 12rpx;
  color: #6b7280;
  font-size: 26rpx;
}

.preview-card,
.result-card,
.faq-card {
  padding: 24rpx;
}

.preview-image {
  width: 100%;
  height: 360rpx;
  background: #f3f4f6;
  border-radius: 8rpx;
}

.info-row {
  margin-top: 12rpx;
  color: #4b5563;
  font-size: 26rpx;
}

.section-title,
.result-title,
.faq-title {
  margin-bottom: 16rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.target-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}

.target-pill {
  height: 72rpx;
  border-radius: 8rpx;
  background: #ffffff;
  color: #374151;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
}

.target-pill-active {
  background: #2563eb;
  color: #ffffff;
}

.custom-row {
  margin-top: 16rpx;
  padding: 0 22rpx;
  height: 88rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  font-size: 28rpx;
}

.custom-input {
  flex: 1;
  text-align: right;
}

.work-canvas {
  position: fixed;
  left: -9999px;
  top: -9999px;
  width: 1px;
  height: 1px;
}
```

- [ ] **Step 4: Create `pages/compress/compress.js`**

Create `pages/compress/compress.js`:

```js
const { compressionTargets } = require('../../utils/presets')
const { formatBytes, clampNumber } = require('../../utils/util')
const { addRecord } = require('../../utils/records')

Page({
  data: {
    targets: compressionTargets,
    targetKb: 100,
    customKb: '',
    imagePath: '',
    imageWidth: 0,
    imageHeight: 0,
    sourceBytes: 0,
    sourceText: '',
    resultPath: '',
    resultBytes: 0,
    resultText: '',
    isWorking: false
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        const file = res.tempFiles[0]
        this.loadImage(file.tempFilePath, file.size || 0)
      },
      fail: () => {
        wx.showToast({ title: '未选择图片', icon: 'none' })
      }
    })
  },

  loadImage(path, bytes) {
    wx.getImageInfo({
      src: path,
      success: (info) => {
        this.setData({
          imagePath: path,
          imageWidth: info.width,
          imageHeight: info.height,
          sourceBytes: bytes,
          sourceText: formatBytes(bytes),
          resultPath: '',
          resultBytes: 0,
          resultText: ''
        })
      },
      fail: () => {
        wx.showToast({ title: '图片读取失败', icon: 'none' })
      }
    })
  },

  selectTarget(event) {
    this.setData({
      targetKb: Number(event.currentTarget.dataset.kb),
      customKb: ''
    })
  },

  inputCustomKb(event) {
    const value = event.detail.value
    const targetKb = clampNumber(value, 10, 5120)
    this.setData({
      customKb: value,
      targetKb
    })
  },

  compressImage() {
    if (!this.data.imagePath || this.data.isWorking) {
      return
    }

    this.setData({ isWorking: true })
    this.exportWithQuality(0.88)
  },

  exportWithQuality(quality) {
    const query = wx.createSelectorQuery()
    query.select('#compressCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const image = canvas.createImage()
        image.onload = () => {
          const maxSide = 1800
          const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
          const width = Math.max(1, Math.round(image.width * scale))
          const height = Math.max(1, Math.round(image.height * scale))
          canvas.width = width
          canvas.height = height
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(image, 0, 0, width, height)
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality,
            success: (fileRes) => this.afterExport(fileRes.tempFilePath, quality),
            fail: () => {
              this.setData({ isWorking: false })
              wx.showToast({ title: '压缩失败', icon: 'none' })
            }
          })
        }
        image.onerror = () => {
          this.setData({ isWorking: false })
          wx.showToast({ title: '图片加载失败', icon: 'none' })
        }
        image.src = this.data.imagePath
      })
  },

  afterExport(path, quality) {
    wx.getFileInfo({
      filePath: path,
      success: (info) => {
        const targetBytes = this.data.targetKb * 1024
        if (info.size > targetBytes && quality > 0.28) {
          this.exportWithQuality(Math.max(0.25, quality - 0.12))
          return
        }

        this.setData({
          resultPath: path,
          resultBytes: info.size,
          resultText: formatBytes(info.size),
          isWorking: false
        })

        addRecord({
          type: 'compress',
          title: '压缩图片',
          sourcePath: this.data.imagePath,
          resultPath: path,
          originalBytes: this.data.sourceBytes,
          resultBytes: info.size,
          width: this.data.imageWidth,
          height: this.data.imageHeight
        })

        if (info.size > targetBytes) {
          wx.showToast({ title: '已尽量压缩，建议调高目标大小', icon: 'none' })
        }
      },
      fail: () => {
        this.setData({ isWorking: false })
        wx.showToast({ title: '读取结果失败', icon: 'none' })
      }
    })
  },

  saveResult() {
    if (!this.data.resultPath) {
      return
    }

    wx.saveImageToPhotosAlbum({
      filePath: this.data.resultPath,
      success: () => wx.showToast({ title: '已保存' }),
      fail: () => wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
    })
  }
})
```

- [ ] **Step 5: Run pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
```

- [ ] **Step 6: Verify compression manually**

In WeChat DevTools:

```text
Open 压缩图片
Choose a JPG larger than 200KB
Select 200KB
Tap 开始压缩
Expected: result appears with result size text
Expected: record is added to 记录 page storage
Tap 保存图片
Expected: success toast or clear permission failure message
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/compress utils/records.js
git commit -m "feat: add image compression flow"
```

---

### Task 6: Resize Page

**Files:**
- Create: `pages/resize/resize.js`
- Create: `pages/resize/resize.wxml`
- Create: `pages/resize/resize.wxss`
- Create: `pages/resize/resize.json`

- [ ] **Step 1: Create `pages/resize/resize.json`**

Create `pages/resize/resize.json`:

```json
{
  "navigationBarTitleText": "修改尺寸"
}
```

- [ ] **Step 2: Create `pages/resize/resize.wxml`**

Create `pages/resize/resize.wxml`:

```xml
<scroll-view class="page resize-page" scroll-y type="list">
  <view class="card upload-card" bindtap="chooseImage" wx:if="{{!imagePath}}">
    <view class="upload-title">选择图片</view>
    <view class="upload-desc">选择后可按像素或常用模板修改尺寸</view>
  </view>

  <view wx:if="{{imagePath}}" class="card preview-card">
    <image class="preview-image" src="{{imagePath}}" mode="aspectFit"></image>
    <view class="info-row">原图尺寸：{{imageWidth}}x{{imageHeight}}px</view>
  </view>

  <view class="section">
    <view class="section-title">常用尺寸模板</view>
    <view class="template-grid">
      <view
        wx:for="{{templates}}"
        wx:key="id"
        class="template-pill {{selectedTemplate === item.id ? 'template-pill-active' : ''}}"
        data-id="{{item.id}}"
        bindtap="selectTemplate"
      >
        <view>{{item.name}}</view>
        <text>{{item.width}}x{{item.height}}</text>
      </view>
    </view>
    <view class="tiny muted template-note">这里只提供尺寸模板，不做人脸检测、审核、换装或订单服务。</view>
  </view>

  <view class="section card form-card">
    <view class="form-row">
      <text>宽度</text>
      <input type="number" value="{{targetWidth}}" bindinput="inputWidth" />
      <text>px</text>
    </view>
    <view class="form-row">
      <text>高度</text>
      <input type="number" value="{{targetHeight}}" bindinput="inputHeight" />
      <text>px</text>
    </view>
    <view class="switch-row">
      <text>保持比例</text>
      <switch checked="{{keepRatio}}" bindchange="toggleRatio" />
    </view>
  </view>

  <view class="section tiny muted">关闭保持比例可能导致图片变形。请按目标系统要求选择尺寸。</view>

  <button class="primary-button section" bindtap="resizeImage" disabled="{{!imagePath || isWorking}}">
    {{isWorking ? '处理中...' : '生成图片'}}
  </button>

  <view wx:if="{{resultPath}}" class="section card result-card">
    <view class="result-title">生成完成</view>
    <view class="info-row">结果尺寸：{{targetWidth}}x{{targetHeight}}px</view>
    <view class="info-row">结果大小：{{resultText}}</view>
    <image class="preview-image" src="{{resultPath}}" mode="aspectFit"></image>
    <button class="secondary-button" bindtap="saveResult">保存图片</button>
  </view>

  <canvas class="work-canvas" type="2d" id="resizeCanvas"></canvas>
  <view class="section ad-slot">广告位预留</view>
</scroll-view>
```

- [ ] **Step 3: Create `pages/resize/resize.wxss`**

Create `pages/resize/resize.wxss`:

```css
.upload-card {
  min-height: 280rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #bfdbfe;
}

.upload-title {
  color: #1d4ed8;
  font-size: 36rpx;
  font-weight: 700;
}

.upload-desc {
  margin-top: 12rpx;
  color: #6b7280;
  font-size: 26rpx;
}

.preview-card,
.form-card,
.result-card {
  padding: 24rpx;
}

.preview-image {
  width: 100%;
  height: 360rpx;
  background: #f3f4f6;
  border-radius: 8rpx;
}

.info-row {
  margin-top: 12rpx;
  color: #4b5563;
  font-size: 26rpx;
}

.section-title,
.result-title {
  margin-bottom: 16rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.template-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.template-pill {
  min-height: 108rpx;
  border-radius: 8rpx;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 22rpx;
  font-size: 28rpx;
}

.template-pill text {
  margin-top: 8rpx;
  color: #6b7280;
  font-size: 22rpx;
}

.template-pill-active {
  background: #2563eb;
  color: #ffffff;
}

.template-pill-active text {
  color: #dbeafe;
}

.template-note {
  margin-top: 16rpx;
}

.form-row,
.switch-row {
  min-height: 88rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  border-bottom: 1rpx solid #eef2f7;
  font-size: 28rpx;
}

.form-row:last-child,
.switch-row:last-child {
  border-bottom: 0;
}

.form-row input {
  flex: 1;
  text-align: right;
}

.switch-row {
  justify-content: space-between;
}

.work-canvas {
  position: fixed;
  left: -9999px;
  top: -9999px;
  width: 1px;
  height: 1px;
}
```

- [ ] **Step 4: Create `pages/resize/resize.js`**

Create `pages/resize/resize.js`:

```js
const { sizeTemplates, findTemplateById } = require('../../utils/presets')
const { formatBytes, clampNumber } = require('../../utils/util')
const { addRecord } = require('../../utils/records')

Page({
  data: {
    templates: sizeTemplates,
    selectedTemplate: '',
    imagePath: '',
    imageWidth: 0,
    imageHeight: 0,
    targetWidth: 295,
    targetHeight: 413,
    keepRatio: false,
    resultPath: '',
    resultText: '',
    isWorking: false
  },

  onLoad(options) {
    if (options.template) {
      this.applyTemplate(options.template)
    }
  },

  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        const path = res.tempFiles[0].tempFilePath
        wx.getImageInfo({
          src: path,
          success: (info) => {
            this.setData({
              imagePath: path,
              imageWidth: info.width,
              imageHeight: info.height,
              resultPath: '',
              resultText: ''
            })
          },
          fail: () => wx.showToast({ title: '图片读取失败', icon: 'none' })
        })
      },
      fail: () => wx.showToast({ title: '未选择图片', icon: 'none' })
    })
  },

  selectTemplate(event) {
    this.applyTemplate(event.currentTarget.dataset.id)
  },

  applyTemplate(id) {
    const template = findTemplateById(id)
    if (!template) {
      return
    }
    this.setData({
      selectedTemplate: template.id,
      targetWidth: template.width,
      targetHeight: template.height,
      keepRatio: false
    })
  },

  inputWidth(event) {
    const width = clampNumber(event.detail.value, 1, 4096)
    const next = { targetWidth: width, selectedTemplate: '' }
    if (this.data.keepRatio && this.data.imageWidth) {
      next.targetHeight = Math.round(width * this.data.imageHeight / this.data.imageWidth)
    }
    this.setData(next)
  },

  inputHeight(event) {
    const height = clampNumber(event.detail.value, 1, 4096)
    const next = { targetHeight: height, selectedTemplate: '' }
    if (this.data.keepRatio && this.data.imageHeight) {
      next.targetWidth = Math.round(height * this.data.imageWidth / this.data.imageHeight)
    }
    this.setData(next)
  },

  toggleRatio(event) {
    this.setData({ keepRatio: event.detail.value })
  },

  resizeImage() {
    if (!this.data.imagePath || this.data.isWorking) {
      return
    }

    this.setData({ isWorking: true })
    const query = wx.createSelectorQuery()
    query.select('#resizeCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const image = canvas.createImage()
        image.onload = () => {
          const width = clampNumber(this.data.targetWidth, 1, 4096)
          const height = clampNumber(this.data.targetHeight, 1, 4096)
          canvas.width = width
          canvas.height = height
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(image, 0, 0, width, height)
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality: 0.9,
            success: (fileRes) => this.afterExport(fileRes.tempFilePath, width, height),
            fail: () => {
              this.setData({ isWorking: false })
              wx.showToast({ title: '生成失败', icon: 'none' })
            }
          })
        }
        image.onerror = () => {
          this.setData({ isWorking: false })
          wx.showToast({ title: '图片加载失败', icon: 'none' })
        }
        image.src = this.data.imagePath
      })
  },

  afterExport(path, width, height) {
    wx.getFileInfo({
      filePath: path,
      success: (info) => {
        this.setData({
          targetWidth: width,
          targetHeight: height,
          resultPath: path,
          resultText: formatBytes(info.size),
          isWorking: false
        })

        addRecord({
          type: 'resize',
          title: '修改尺寸',
          sourcePath: this.data.imagePath,
          resultPath: path,
          resultBytes: info.size,
          width,
          height
        })
      },
      fail: () => {
        this.setData({ isWorking: false })
        wx.showToast({ title: '读取结果失败', icon: 'none' })
      }
    })
  },

  saveResult() {
    if (!this.data.resultPath) {
      return
    }

    wx.saveImageToPhotosAlbum({
      filePath: this.data.resultPath,
      success: () => wx.showToast({ title: '已保存' }),
      fail: () => wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
    })
  }
})
```

- [ ] **Step 5: Run pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
```

- [ ] **Step 6: Verify resize manually**

In WeChat DevTools:

```text
Open 修改尺寸 from home
Choose an image
Tap 一寸
Expected: width 295 and height 413
Tap 生成图片
Expected: result appears with 295x413px text
Tap 首页 学信网 template
Expected: resize page opens with width 480 and height 640
Expected: no wording promises a full ID-photo service
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/resize
git commit -m "feat: add image resize flow"
```

---

### Task 7: PDF Utility And Tests

**Files:**
- Create: `utils/pdf.js`
- Create: `tests/pdf.test.js`

- [ ] **Step 1: Create failing PDF utility tests**

Create `tests/pdf.test.js`:

```js
const assert = require('assert')
const { escapePdfText, buildPdfFromJpegs } = require('../utils/pdf')

assert.strictEqual(escapePdfText('a(b)c\\d'), 'a\\(b\\)c\\\\d')

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xd9])
const pdf = buildPdfFromJpegs([
  { bytes: jpegBytes, width: 100, height: 200 },
  { bytes: jpegBytes, width: 200, height: 100 }
])

const text = Buffer.from(pdf).toString('latin1')
assert.ok(text.startsWith('%PDF-1.3'))
assert.ok(text.includes('/Type /Page'))
assert.ok(text.includes('/Subtype /Image'))
assert.ok(text.includes('%%EOF'))

console.log('pdf tests passed')
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node tests/pdf.test.js
```

Expected:

```text
Error: Cannot find module '../utils/pdf'
```

- [ ] **Step 3: Create `utils/pdf.js`**

Create `utils/pdf.js`:

```js
function escapePdfText(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function toBytes(value) {
  if (value instanceof Uint8Array) {
    return value
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value)
  }
  return new Uint8Array(value)
}

function asciiBytes(text) {
  const bytes = new Uint8Array(text.length)
  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.charCodeAt(index) & 0xff
  }
  return bytes
}

function concatBytes(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const output = new Uint8Array(total)
  let offset = 0
  chunks.forEach((chunk) => {
    output.set(chunk, offset)
    offset += chunk.length
  })
  return output
}

function buildPdfFromJpegs(images) {
  const objects = []
  const pages = []

  images.forEach((image, index) => {
    const pageNumber = 3 + index * 3
    const contentNumber = pageNumber + 1
    const imageNumber = pageNumber + 2
    const width = Math.max(1, Math.round(image.width))
    const height = Math.max(1, Math.round(image.height))
    const name = `Im${index + 1}`
    const imageBytes = toBytes(image.bytes)

    pages.push(`${pageNumber} 0 R`)

    objects.push({
      number: pageNumber,
      bytes: asciiBytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /${name} ${imageNumber} 0 R >> >> /Contents ${contentNumber} 0 R >>`)
    })

    const content = `q\n${width} 0 0 ${height} 0 0 cm\n/${name} Do\nQ\n`
    objects.push({
      number: contentNumber,
      bytes: asciiBytes(`<< /Length ${content.length} >>\nstream\n${content}endstream`)
    })

    const header = asciiBytes(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`)
    const footer = asciiBytes('\nendstream')
    objects.push({
      number: imageNumber,
      bytes: concatBytes([header, imageBytes, footer])
    })
  })

  const catalog = {
    number: 1,
    bytes: asciiBytes('<< /Type /Catalog /Pages 2 0 R >>')
  }
  const pagesObject = {
    number: 2,
    bytes: asciiBytes(`<< /Type /Pages /Kids [${pages.join(' ')}] /Count ${pages.length} >>`)
  }

  const ordered = [catalog, pagesObject].concat(objects).sort((a, b) => a.number - b.number)
  const chunks = [asciiBytes('%PDF-1.3\n')]
  const offsets = [0]

  ordered.forEach((object) => {
    offsets[object.number] = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    chunks.push(asciiBytes(`${object.number} 0 obj\n`))
    chunks.push(object.bytes)
    chunks.push(asciiBytes('\nendobj\n'))
  })

  const xrefOffset = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const maxObject = ordered[ordered.length - 1].number
  let xref = `xref\n0 ${maxObject + 1}\n0000000000 65535 f \n`
  for (let index = 1; index <= maxObject; index += 1) {
    const offset = offsets[index] || 0
    xref += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  xref += `trailer\n<< /Size ${maxObject + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  chunks.push(asciiBytes(xref))

  return concatBytes(chunks)
}

module.exports = {
  escapePdfText,
  buildPdfFromJpegs
}
```

- [ ] **Step 4: Run PDF tests**

Run:

```bash
node tests/pdf.test.js
```

Expected:

```text
pdf tests passed
```

- [ ] **Step 5: Run all pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
node tests/pdf.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
pdf tests passed
```

- [ ] **Step 6: Commit if git is available**

If `git status --short` works, run:

```bash
git add utils/pdf.js tests/pdf.test.js
git commit -m "test: add lightweight PDF writer"
```

---

### Task 8: 图片转PDF Page

**Files:**
- Create: `pages/pdf/pdf.js`
- Create: `pages/pdf/pdf.wxml`
- Create: `pages/pdf/pdf.wxss`
- Create: `pages/pdf/pdf.json`

- [ ] **Step 1: Create `pages/pdf/pdf.json`**

Create `pages/pdf/pdf.json`:

```json
{
  "navigationBarTitleText": "图片转PDF"
}
```

- [ ] **Step 2: Create `pages/pdf/pdf.wxml`**

Create `pages/pdf/pdf.wxml`:

```xml
<scroll-view class="page pdf-page" scroll-y type="list">
  <view class="card intro-card">
    <view class="intro-title">多图合成PDF</view>
    <view class="tiny muted">仅支持把多张图片合成一个 PDF，不做 PDF 编辑、OCR、扫描或格式转换。</view>
  </view>

  <button class="primary-button section" bindtap="chooseImages">选择图片</button>

  <view wx:if="{{images.length}}" class="section image-list">
    <view class="image-item card" wx:for="{{images}}" wx:key="id">
      <image class="thumb" src="{{item.path}}" mode="aspectFill"></image>
      <view class="image-meta">
        <view>第 {{index + 1}} 张</view>
        <view class="tiny muted">{{item.width}}x{{item.height}}px</view>
      </view>
      <view class="image-actions">
        <button size="mini" data-index="{{index}}" bindtap="moveUp">上移</button>
        <button size="mini" data-index="{{index}}" bindtap="moveDown">下移</button>
        <button size="mini" data-index="{{index}}" bindtap="removeImage">删除</button>
      </view>
    </view>
  </view>

  <button class="primary-button section" bindtap="generatePdf" disabled="{{!images.length || isWorking}}">
    {{isWorking ? '生成中...' : '生成PDF'}}
  </button>

  <view wx:if="{{pdfPath}}" class="section card result-card">
    <view class="result-title">PDF 已生成</view>
    <view class="tiny muted">{{pdfName}}</view>
    <button class="secondary-button section" bindtap="openPdf">预览PDF</button>
    <button class="secondary-button section" bindtap="sharePdf">转发给好友</button>
  </view>

  <canvas class="work-canvas" type="2d" id="pdfCanvas"></canvas>
  <view class="section ad-slot">广告位预留</view>
</scroll-view>
```

- [ ] **Step 3: Create `pages/pdf/pdf.wxss`**

Create `pages/pdf/pdf.wxss`:

```css
.intro-card,
.result-card {
  padding: 24rpx;
}

.intro-title,
.result-title {
  margin-bottom: 12rpx;
  font-size: 34rpx;
  font-weight: 700;
}

.image-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.image-item {
  padding: 18rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 8rpx;
  background: #f3f4f6;
}

.image-meta {
  flex: 1;
  font-size: 28rpx;
}

.image-actions {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.work-canvas {
  position: fixed;
  left: -9999px;
  top: -9999px;
  width: 1px;
  height: 1px;
}
```

- [ ] **Step 4: Create `pages/pdf/pdf.js`**

Create `pages/pdf/pdf.js`:

```js
const { buildId } = require('../../utils/util')
const { addRecord } = require('../../utils/records')
const { buildPdfFromJpegs } = require('../../utils/pdf')

Page({
  data: {
    images: [],
    pdfPath: '',
    pdfName: '',
    isWorking: false
  },

  chooseImages() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        const files = res.tempFiles || []
        this.loadImages(files.map(file => file.tempFilePath))
      },
      fail: () => wx.showToast({ title: '未选择图片', icon: 'none' })
    })
  },

  loadImages(paths) {
    const loaded = []
    let remaining = paths.length
    if (!remaining) {
      return
    }

    paths.forEach((path) => {
      wx.getImageInfo({
        src: path,
        success: (info) => {
          loaded.push({
            id: buildId('pdf_image'),
            path,
            width: info.width,
            height: info.height
          })
        },
        complete: () => {
          remaining -= 1
          if (remaining === 0) {
            this.setData({
              images: loaded.slice(0, 9),
              pdfPath: '',
              pdfName: ''
            })
          }
        }
      })
    })
  },

  moveUp(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index <= 0) {
      return
    }
    const images = this.data.images.slice()
    const current = images[index]
    images[index] = images[index - 1]
    images[index - 1] = current
    this.setData({ images })
  },

  moveDown(event) {
    const index = Number(event.currentTarget.dataset.index)
    if (index >= this.data.images.length - 1) {
      return
    }
    const images = this.data.images.slice()
    const current = images[index]
    images[index] = images[index + 1]
    images[index + 1] = current
    this.setData({ images })
  },

  removeImage(event) {
    const index = Number(event.currentTarget.dataset.index)
    const images = this.data.images.slice()
    images.splice(index, 1)
    this.setData({ images, pdfPath: '', pdfName: '' })
  },

  generatePdf() {
    if (!this.data.images.length || this.data.isWorking) {
      return
    }

    this.setData({ isWorking: true })
    this.exportImagesForPdf()
  },

  exportImagesForPdf() {
    const output = []
    let index = 0
    const next = () => {
      if (index >= this.data.images.length) {
        this.writePdf(output)
        return
      }
      this.exportSingleImage(this.data.images[index], (item) => {
        output.push(item)
        index += 1
        next()
      })
    }
    next()
  },

  exportSingleImage(item, done) {
    const query = wx.createSelectorQuery()
    query.select('#pdfCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const image = canvas.createImage()
        image.onload = () => {
          const maxSide = 1400
          const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
          const width = Math.max(1, Math.round(image.width * scale))
          const height = Math.max(1, Math.round(image.height * scale))
          canvas.width = width
          canvas.height = height
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(image, 0, 0, width, height)
          wx.canvasToTempFilePath({
            canvas,
            fileType: 'jpg',
            quality: 0.86,
            success: (fileRes) => {
              const fs = wx.getFileSystemManager()
              const bytes = fs.readFileSync(fileRes.tempFilePath)
              done({ bytes, width, height })
            },
            fail: () => this.failPdf('图片转换失败')
          })
        }
        image.onerror = () => this.failPdf('图片加载失败')
        image.src = item.path
      })
  },

  writePdf(images) {
    const pdfBytes = buildPdfFromJpegs(images)
    const fs = wx.getFileSystemManager()
    const name = `照片改大小_${Date.now()}.pdf`
    const path = `${wx.env.USER_DATA_PATH}/${name}`
    fs.writeFile({
      filePath: path,
      data: pdfBytes.buffer,
      encoding: 'binary',
      success: () => {
        this.setData({
          pdfPath: path,
          pdfName: name,
          isWorking: false
        })
        addRecord({
          type: 'pdf',
          title: '图片转PDF',
          resultPath: path,
          resultBytes: pdfBytes.length
        })
      },
      fail: () => this.failPdf('PDF 写入失败')
    })
  },

  failPdf(message) {
    this.setData({ isWorking: false })
    wx.showToast({ title: message, icon: 'none' })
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
  },

  sharePdf() {
    if (!this.data.pdfPath) {
      return
    }
    wx.shareFileMessage({
      filePath: this.data.pdfPath,
      fileName: this.data.pdfName,
      fail: () => wx.showToast({ title: '转发失败', icon: 'none' })
    })
  }
})
```

- [ ] **Step 5: Run all pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
node tests/pdf.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
pdf tests passed
```

- [ ] **Step 6: Verify PDF manually**

In WeChat DevTools:

```text
Open 图片转PDF
Choose 2-3 images
Move second image up
Delete one image
Tap 生成PDF
Expected: PDF path appears and record is added
Tap 预览PDF
Expected: wx.openDocument opens the generated PDF
Expected: page copy says it does not do PDF editing, OCR, scanning, or format conversion
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/pdf
git commit -m "feat: add image to pdf flow"
```

---

### Task 9: History Page

**Files:**
- Create: `pages/history/history.js`
- Create: `pages/history/history.wxml`
- Create: `pages/history/history.wxss`
- Create: `pages/history/history.json`

- [ ] **Step 1: Create `pages/history/history.json`**

Create `pages/history/history.json`:

```json
{
  "navigationBarTitleText": "处理记录"
}
```

- [ ] **Step 2: Create `pages/history/history.wxml`**

Create `pages/history/history.wxml`:

```xml
<scroll-view class="page history-page" scroll-y type="list">
  <view class="history-head">
    <view class="history-title">最近记录</view>
    <button size="mini" bindtap="clearAll" wx:if="{{records.length}}">清空</button>
  </view>

  <view wx:if="{{!records.length}}" class="card empty-card">
    <view class="empty-title">暂无记录</view>
    <view class="tiny muted">处理完成后会在本地保留最近 10 条记录。</view>
  </view>

  <view class="record-list" wx:else>
    <view class="record-card card" wx:for="{{records}}" wx:key="id">
      <view class="record-main">
        <view class="record-title">{{item.title}}</view>
        <view class="tiny muted">{{item.timeText}}</view>
        <view class="tiny muted">{{item.sizeText}}</view>
      </view>
      <view class="record-actions">
        <button size="mini" data-path="{{item.resultPath}}" data-type="{{item.type}}" bindtap="openRecord">打开</button>
        <button size="mini" data-id="{{item.id}}" bindtap="deleteOne">删除</button>
      </view>
    </view>
  </view>

  <view class="section ad-slot">广告位预留</view>
</scroll-view>
```

- [ ] **Step 3: Create `pages/history/history.wxss`**

Create `pages/history/history.wxss`:

```css
.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.history-title {
  font-size: 40rpx;
  font-weight: 700;
}

.empty-card {
  margin-top: 28rpx;
  padding: 40rpx 24rpx;
  text-align: center;
}

.empty-title {
  margin-bottom: 12rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.record-list {
  margin-top: 28rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.record-card {
  padding: 22rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.record-main {
  flex: 1;
}

.record-title {
  font-size: 30rpx;
  font-weight: 700;
}

.record-actions {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
```

- [ ] **Step 4: Create `pages/history/history.js`**

Create `pages/history/history.js`:

```js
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
    const records = readRecords().map(record => ({
      ...record,
      timeText: formatDateTime(new Date(record.createdAt)),
      sizeText: record.resultBytes ? `结果 ${formatBytes(record.resultBytes)}` : ''
    }))
    this.setData({ records })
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
      fail: () => wx.showToast({ title: '预览失败', icon: 'none' })
    })
  },

  deleteOne(event) {
    deleteRecord(event.currentTarget.dataset.id)
    this.refreshRecords()
  },

  clearAll() {
    wx.showModal({
      title: '清空记录',
      content: '只会清空本地记录，不会影响已保存到相册或已转发的文件。',
      success: (res) => {
        if (res.confirm) {
          clearStoredRecords()
          this.refreshRecords()
        }
      }
    })
  }
})
```

- [ ] **Step 5: Run all pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
node tests/pdf.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
pdf tests passed
```

- [ ] **Step 6: Verify history manually**

In WeChat DevTools:

```text
Generate one compressed image
Generate one resized image
Generate one PDF
Open 记录 tab
Expected: records appear newest first
Tap 打开 on image record
Expected: image preview opens
Tap 打开 on PDF record
Expected: PDF preview opens
Tap 清空
Expected: records list becomes empty
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/history
git commit -m "feat: add local processing history"
```

---

### Task 10: 我的 Page And FAQ

**Files:**
- Create: `pages/me/me.js`
- Create: `pages/me/me.wxml`
- Create: `pages/me/me.wxss`
- Create: `pages/me/me.json`

- [ ] **Step 1: Create `pages/me/me.json`**

Create `pages/me/me.json`:

```json
{
  "navigationBarTitleText": "我的"
}
```

- [ ] **Step 2: Create `pages/me/me.wxml`**

Create `pages/me/me.wxml`:

```xml
<scroll-view class="page me-page" scroll-y type="list">
  <view class="card privacy-card">
    <view class="card-title">隐私说明</view>
    <view class="tiny muted">图片优先在本地处理，不登录，不采集手机号，不主动上传照片。请在处理完成后及时保存结果。</view>
  </view>

  <view class="section">
    <view class="section-title">使用帮助</view>
    <view class="faq-card card" wx:for="{{faqItems}}" wx:key="question">
      <view class="faq-question">{{item.question}}</view>
      <view class="tiny muted">{{item.answer}}</view>
    </view>
  </view>

  <view class="section card action-list">
    <button open-type="feedback" class="plain-action">意见反馈</button>
    <button open-type="share" class="plain-action">分享给好友</button>
    <button class="plain-action" bindtap="clearCache">清理本地记录</button>
  </view>

  <view class="version tiny muted">版本 0.1.0</view>
</scroll-view>
```

- [ ] **Step 3: Create `pages/me/me.wxss`**

Create `pages/me/me.wxss`:

```css
.privacy-card,
.faq-card,
.action-list {
  padding: 24rpx;
}

.card-title,
.section-title {
  margin-bottom: 16rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.faq-card {
  margin-bottom: 16rpx;
}

.faq-question {
  margin-bottom: 10rpx;
  font-size: 28rpx;
  font-weight: 700;
}

.plain-action {
  height: 88rpx;
  line-height: 88rpx;
  padding: 0;
  background: transparent;
  text-align: left;
  font-size: 30rpx;
  border-bottom: 1rpx solid #eef2f7;
}

.plain-action::after {
  border: 0;
}

.plain-action:last-child {
  border-bottom: 0;
}

.version {
  margin-top: 28rpx;
  text-align: center;
}
```

- [ ] **Step 4: Create `pages/me/me.js`**

Create `pages/me/me.js`:

```js
const { faqItems } = require('../../utils/presets')
const { clearStoredRecords } = require('../../utils/records')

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
      content: '会清空小程序内的最近处理记录，不会删除已经保存到相册或已转发的文件。',
      success: (res) => {
        if (res.confirm) {
          clearStoredRecords()
          wx.showToast({ title: '已清理' })
        }
      }
    })
  }
})
```

- [ ] **Step 5: Run all pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
node tests/pdf.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
pdf tests passed
```

- [ ] **Step 6: Verify 我的 manually**

In WeChat DevTools:

```text
Open 我的 tab
Expected: privacy copy says no login, no phone number, no active upload
Expected: FAQ includes “照片怎么改KB？” but main navigation still says “压缩图片”
Tap 清理本地记录
Expected: confirmation modal appears and records are cleared after confirm
```

- [ ] **Step 7: Commit if git is available**

If `git status --short` works, run:

```bash
git add pages/me
git commit -m "feat: add help and privacy page"
```

---

### Task 11: Final Product QA And Cleanup

**Files:**
- Modify only files that fail QA: `app.json`, `app.wxss`, page files, utility files
- Optionally delete unused template files: `pages/logs/logs.js`, `pages/logs/logs.wxml`, `pages/logs/logs.wxss`, `pages/logs/logs.json`

- [ ] **Step 1: Run all pure tests**

Run:

```bash
node tests/util.test.js
node tests/presets.test.js
node tests/records.test.js
node tests/pdf.test.js
```

Expected:

```text
util tests passed
preset tests passed
records tests passed
pdf tests passed
```

- [ ] **Step 2: Scan for disallowed v0.1 promises**

Run:

```bash
rg -n "换底色|OCR|扫描|PDF转|PDF 转|登录|手机号|云开发|订单|会员|改KB" app.js app.json app.wxss pages utils
```

Expected:

```text
pages/me/me.wxml or utils/presets.js may mention 改KB only in FAQ/help copy.
No homepage or primary tool text should mention 改KB.
No file should expose 换底色 as a v0.1 feature.
No code should call wx.login.
```

- [ ] **Step 3: Remove unused logs page if no longer referenced**

Run:

```bash
rg -n "pages/logs|logs" app.json pages app.js utils
```

Expected:

```text
No matches for pages/logs or default logs storage.
```

If there are no references, delete these files:

```text
pages/logs/logs.js
pages/logs/logs.wxml
pages/logs/logs.wxss
pages/logs/logs.json
```

- [ ] **Step 4: WeChat DevTools full smoke test**

In WeChat DevTools, complete this checklist:

```text
Launch app without compile errors
Home tab shows 照片改大小 and approved positioning copy
Home primary CTA offers 压缩图片 and 修改尺寸 only
Home has 压缩图片, 修改尺寸, 图片转PDF entries
Home has no 换底色 entry
Compress JPG to 200KB target
Resize one image using 学信网 template
Generate PDF from 2 images
History shows three records, newest first
My page shows privacy and FAQ
No login consent prompt appears
No phone number prompt appears
```

- [ ] **Step 5: Package size and syntax check in WeChat DevTools**

Use WeChat DevTools:

```text
Click 编译
Click 预览
Check console for JavaScript errors
Check upload/package panel for package size warnings
```

Expected:

```text
No compile errors
No runtime errors during smoke flows
Package size remains within WeChat mini program limits
```

- [ ] **Step 6: Commit if git is available**

If `git status --short` works, run:

```bash
git add app.js app.json app.wxss pages utils tests
git commit -m "feat: complete photo size mvp"
```

---

## Self-Review

Spec coverage:

- Product name and positioning: Task 4.
- Target users and user stories: covered by user-facing flows in Tasks 4-10.
- 压缩图片: Task 5.
- 修改尺寸 with common templates: Task 6.
- 图片转PDF as multi-image PDF only: Tasks 7-8.
- 换底色 excluded from v0.1: Tasks 4 and 11 scan.
- Local-first privacy: Tasks 1, 4, 10, 11.
- Ad placements after primary tools/results: Tasks 4-6, 8-9.
- No login/phone/cloud development: Tasks 1, 10, 11.
- Records and local cache: Tasks 3 and 9.

Placeholder scan:

- The plan avoids unfinished-marker language and undefined implementation placeholders.
- Every created file has concrete contents or a concrete deletion condition.
- Test commands include expected output.

Type consistency:

- Record fields match across `utils/records.js`, compression, resize, PDF, and history pages.
- Preset IDs match `utils/presets.js`, home template navigation, and resize page `onLoad`.
- PDF utility exports match the PDF page import.
