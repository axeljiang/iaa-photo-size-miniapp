# IAA WeChat Mini Program Research Memory

Last updated: 2026-05-18

Purpose: preserve the core context of the product-direction discussion so future Codex turns can continue even if chat context is compacted.

## Screenshot Archive

The competitor bottom-tab screenshots were copied from WeChat temp files into this workspace so they survive chat compaction and temp cleanup.

Archived directory:

- `research-assets/screenshots/`

Archived competitor screenshots:

### 1. 照片修改大小尺寸

- `research-assets/screenshots/01-photo-resize-home.jpg`
- `research-assets/screenshots/01-photo-resize-format.jpg`
- `research-assets/screenshots/01-photo-resize-more-tools.jpg`

### 2. 照片换背景底色苍晨

- `research-assets/screenshots/02-bg-color-home.jpg`
- `research-assets/screenshots/02-bg-color-suit.jpg`
- `research-assets/screenshots/02-bg-color-id-photo.jpg`
- `research-assets/screenshots/02-bg-color-hd.jpg`
- `research-assets/screenshots/02-bg-color-collage.jpg`

### 3. 标准证件照换底色

- `research-assets/screenshots/03-standard-id-home.jpg`
- `research-assets/screenshots/03-standard-id-order.jpg`
- `research-assets/screenshots/03-standard-id-mine.jpg`

### 4. 图片转pdf全能王

- `research-assets/screenshots/04-image-to-pdf-home.jpg`
- `research-assets/screenshots/04-image-to-pdf-history.jpg`

### 5. PDF合成助手

- `research-assets/screenshots/05-pdf-merge-home.jpg`
- `research-assets/screenshots/05-pdf-merge-history.jpg`
- `research-assets/screenshots/05-pdf-merge-more.jpg`

### 6. 超级全能扫描王

- `research-assets/screenshots/06-scanner-home.jpg`
- `research-assets/screenshots/06-scanner-docs.jpg`
- `research-assets/screenshots/06-scanner-mine.jpg`

Note: the earlier WeChat Index and mini-program search-result screenshots were summarized as structured text below. They were originally sent inline in chat without stable file paths available in this workspace, so they are not yet archived as image files.

## User Context

- User is an individual developer without a company entity.
- Goal: build a WeChat mini program monetized mainly through IAA ads.
- The user wants evidence-driven direction selection, not speculative brainstorming.
- The user is willing to collect WeChat Index and WeChat mini-program search screenshots manually, then asks Codex to analyze.
- The user is skeptical of weak user stories and asks for explicit demand discovery and screening logic.

## Abandoned Or Downgraded Directions

### World Cup / Soccer Watch Tool

Initially considered: "世界杯观赛工具 + 轻互动".

Reason downgraded:
- "世界杯" / FIFA / World Cup naming and official schedule/IP have copyright and compliance risk.
- WeChat mini-program search for "世界杯" showed almost no real World Cup-related mini programs.
- Direction may require careful generic football positioning and still has event/IP risk.

Conclusion: do not use this as first IAA direction unless later doing a highly generic, non-official football utility.

### Hotspot Share Cards / Exam Countdown / Meme Tools

These were considered but user pushed back:
- "热点分享卡" lacked a concrete user story.
- "高考倒计时卡" has questionable user scenario: sending countdown cards to students may increase pressure.
- "表情包" demand is high, but WeChat chat already has built-in emoji/meme search. A standalone mini program is hard to justify unless it offers a sharply differentiated workflow.

Conclusion: avoid directions whose usage path is unclear or whose core capability is already native inside WeChat chat.

## WeChat Index Data Collected By User

### Broad Hot Topics

Date shown in screenshots: 2026-05-17 index.

- 高考: 169,448,217
- 中考: 113,681,137
- 520: 105,961,566
- 表情包: 84,202,081
- 祝福语: 21,393,460
- MBTI: 17,281,879
- 毕业季: 17,209,327
- 朋友圈文案: 4,439,886
- 今天吃什么: 686,563
- 头像框: 527,337

Interpretation:
- These are high-volume topics, but many are content/consumption/search-intent topics rather than tool-use intent.
- High index alone is not enough for an IAA mini program direction.

### More Specific Hot Terms

- 高考加油: 26,296,528
- 高考倒计时: 10,887,382
- 中考加油: 7,496,750
- 高考祝福: 2,036,655
- 520文案: 1,027,949
- 斗图: 287,838
- 表情包制作: 283,252
- 520祝福语: 52,552
- 毕业祝福: 39,927
- 表情包生成: 1,867

Interpretation:
- "表情包" as a broad term is huge, but "表情包制作/生成" is much smaller.
- User correctly noted that users may still search broad terms when they want a tool, but WeChat already offers built-in expression search, weakening standalone mini-program value.

### Strong-Intent Tool Terms

- 证件照: 4,900,945
- 头像制作: 827,806
- 测网速: 252,475
- 证件照换底色: 191,168
- 图片转PDF: 177,269
- 图片压缩: 174,353
- 名字贴: 171,460
- 九宫格切图: 28,801
- 长图拼接: 20,813
- 随机抽签: 11,901

Interpretation:
- These are lower than broad hot topics but show stronger utility intent.
- "证件照 / 换底色 / 图片压缩 / 图片转PDF" look especially relevant for IAA mini programs because they are task-based, quick, and often needed in WeChat/mobile contexts.

## Current Main Thesis

Most promising first direction is not a full "证件照服务", not a full "PDF工具箱", and not a scanner app.

Preferred direction:

**照片改KB尺寸助手 / 照片处理助手**

Positioning:
- A lightweight photo/file-preprocessing utility for "材料提交前处理".
- User problem: before submitting forms, exams, job applications, school systems, government/service portals, or document materials, users need to quickly adjust photo size, KB, format, background color, or convert images to PDF.
- Why WeChat mini program fits: no install, quick one-off use, easy to access from WeChat search, and files/photos often already live on the phone.
- Monetization fit: high-intent repeated utility pages can show banner/native ads; optional video ad can unlock batch/high-res/export extras.

## Recommended MVP Feature Set

Core:
1. 图片压缩 / 改KB
   - Presets: 10KB, 20KB, 50KB, 100KB, 200KB, 500KB, custom.
   - Should be client-side where possible to reduce marginal cost.
2. 图片改尺寸
   - Custom width/height.
   - Common presets: 一寸, 小一寸, 二寸, 小二寸, 身份证, 学信网, 驾驶证, 社保证, etc.
3. 换底色
   - White, blue, red, transparent, custom color.
   - Needs validation of segmentation/matting cost and quality. If server/API cost is high, gate it behind usage limits or defer.
4. 图片转PDF
   - Multi-image to PDF, simple sorting, export.
   - Avoid becoming a full PDF toolbox at MVP.

Do not build first:
- Full PDF editor/converter suite.
- Scanner/OCR app.
- Professional paid ID-photo order workflow.
- AI dress-up, old-photo restoration, HD enhancement, or other high-compute features.
- Open community, UGC, or social feed.

## WeChat Mini Program Search Evidence

User searched and shared first/second screen results for:
- 照片
- 证件照
- 换底色
- PDF
- 图片压缩
- 扫描

Observed patterns:

### 证件照

- High commercial intent and many ads.
- Includes strong offline/professional players such as 海马体.
- Many mini programs mix paid services, ID photo generation, background color, and size changes.
- Competition and trust/compliance requirements are higher.

### 换底色

- Multiple smaller/personal developers show 300+ or 1000+ recent usage.
- The keyword often maps to ID-photo background replacement.
- Strong personal-developer opportunity, but matting quality and cost matter.

### 图片压缩

- Many personal-developer tools.
- Multiple results with 1000+ recent usage.
- Lower complexity, lower marginal cost, and less brand competition than "证件照".
- Strong evidence for a practical first feature.

### PDF

- Many tools and some large incumbents like WPS/Kingsoft.
- Demand is real, but "PDF toolbox" is broad and saturated.
- Best to include only image-to-PDF in MVP.

### 扫描

- Scanner apps can show high recent usage, some 1万+.
- But scanner/OCR needs camera flow, edge detection, perspective correction, enhancement, document management, and may compete with WPS/scanner incumbents.
- Not ideal as first direction for a solo IAA MVP.

### 照片

- Broad umbrella keyword. Results mix ID photo, photo resize, compression, background color, albums, and image tools.
- Useful for SEO naming but not enough to define one product.

## Competitor Screenshots And Lessons

### 1. 照片修改大小尺寸

Observed tabs:
- 图片压缩/修改大小
- 类型转换 jpg/png
- 更多工具

Observed product flow:
- Upload image.
- Set file width/height.
- Set file quality.
- Show adjusted file info.
- Download file.

Strengths:
- Very direct and low-friction.
- Hits "图片压缩 / 改大小 / jpg/png转换" search intent.
- Lightweight enough for personal developer and IAA.

Weaknesses:
- Rough UI.
- Large ad before primary function.
- Download button appears before upload/result.
- Inputs and units are not very polished.

Borrow:
- Direct upload -> adjust -> download flow.
- Width/height/quality controls.
- jpg/png conversion as a secondary tab.

Improve:
- Better visual hierarchy.
- Real-time estimated file size.
- Better presets and validation.
- More user trust and privacy copy.

### 2. 照片换背景底色苍晨

Observed bottom tabs:
- 照片换背景
- 照片换正装
- 证件照制作
- 照片变高清
- 拼图工具

Observed features:
- Upload area.
- Background colors: transparent, white, red, blue, gradients, custom.
- Buttons: 转换背景, 更多颜色.
- Tool cards: 旧版换背景底色, 图片改尺寸, 高清证件照, 图片变高清.
- 证件照制作 page includes search, common specs, certificates, exams, visas, and spec list.
- 拼图工具 includes quick collage, long collage, ID front/back stitching, grid cutting, templates.

Strengths:
- Strong matrix around photo/ID needs.
- Good spec library model.
- Good proof that "换底色" can be an entry point into many related tasks.

Weaknesses:
- Too many features for MVP.
- Ads are heavy.
- High-compute features like HD and dress-up may raise cost.

Borrow:
- Spec categories and search.
- Background color selector.
- Tool matrix taxonomy.
- "完成后删除照片 / 隐私安全" type trust language.

Avoid:
- Full feature matrix at launch.
- HD enhancement and dress-up unless cost is validated.

### 3. 标准证件照换底色

Observed tabs:
- 首页
- 订单
- 我的

Observed homepage:
- Big hero: "各类证件照 一键搞定".
- Search box for spec names.
- Grid: 一寸, 小一寸, 二寸, 小二寸, 大一寸, 大二寸, 身份证, 学信网, 驾驶证, 社保证, etc.
- Shortcut cells: 换底色, 修改KB, 自定义尺寸.

Observed order/my pages:
- Order page says files/orders are automatically deleted after 7 days and reminds users to save.
- FAQ includes:
  - 为什么证件照不清楚?
  - 照片怎么改为10kb?
  - 怎么付款后还是有水印?
  - 照片改尺寸或者改大小?
  - 为什么付款后保存不到手机相册?

Strengths:
- Spec grid is very clear.
- FAQ reveals real user pain points.
- Privacy/file deletion messaging is important.

Weaknesses:
- More like paid ID-photo service than pure IAA.
- "订单/付款/水印" suggests non-IAA monetization flow.

Borrow:
- Spec grid.
- FAQ topics.
- Privacy/delete messaging.
- "我的" page with help and feedback.

Avoid:
- Paid ID-photo order dependency in first version.

### 4. 图片转PDF全能王

Observed tabs:
- 首页
- 转换记录

Observed homepage:
- Main tools: 图片转PDF, Word转PDF.
- Large section: 无忧PDF转换器, with many PDF conversions.
- Claims: 免费无限次使用, 文件安全不泄露.
- Other tools: 加油优惠查询, 繁体字转换.
- Ad placement below tools.

Observed records page:
- Empty state.
- Shows user ID.
- Message: files auto-delete after 12 hours.

Strengths:
- Clear "image to PDF" entry.
- Uses trust copy and history page.

Weaknesses:
- Broad PDF toolbox is too large and saturated.
- Some unrelated tools weaken positioning.

Borrow:
- Image-to-PDF flow.
- Conversion history.
- Auto-delete copy.

Avoid:
- Full PDF conversion suite.

### 5. PDF合成助手

Observed tabs:
- 首页
- 历史记录
- 更多

Observed homepage:
- Top trust copy: operations completed locally, no leakage; files over 100M should be processed in batches.
- Main buttons: PDF合并, 图片转PDF, PDF转Word, PDF编辑器.
- More grid tools: PDF提取, PDF转图片, 发票合并, OFD转PDF, PDF删除页面, PDF水印, PDF压缩, PDF排序, PDF拆单页, 空白页/旋转/裁剪, 尺寸调整, 页面拷贝.

Observed history/more:
- Saves latest 10 records.
- More page has app version, share to friends, submit product needs, clear local cache.

Strengths:
- Strong local-processing trust message.
- Useful history/cache/feedback structure.
- Mature PDF tool taxonomy.

Weaknesses:
- Too broad for MVP.
- More functions mean more edge cases and maintenance.

Borrow:
- "本地完成 / 不上传 / 不泄露" copy if true.
- History with latest 10 records.
- Clear local cache.
- Submit product need/feedback.

Avoid:
- Full PDF toolbox.

### 6. 超级全能扫描王

Observed tabs:
- 首页
- 文档
- 我的

Observed homepage:
- Big hero: 手机扫描仪.
- Subtitle: 扫描图片生成PDF.
- Primary CTA: 扫描文档.
- Secondary CTA: 扫描证件（身份证、营业执照等）.
- Floating customer-service button.

Observed document page:
- Empty state: 暂无文档记录.

Observed my page:
- Empty membership/activation state: 尚未开通.
- Rows: 我的订单, 意见反馈.
- Floating customer-service button.

Strengths:
- Very focused first screen.
- Clear primary/secondary tasks.
- Simple bottom-tab structure.
- Good empty states.

Weaknesses:
- Scanning/OCR is a more complex category and has strong incumbents.
- May involve paid membership, not pure IAA.
- Camera scanning requires edge detection, perspective correction, enhancement, multi-page management, and export quality.

Borrow:
- One big primary CTA plus one secondary CTA.
- 首页 / 记录 / 我的 tab structure.
- Clean empty states.
- Feedback/customer-service entry.

Avoid:
- Building scanner as first core feature.
- Live camera/OCR/document management at MVP.

## Recommended Product Shape After Six Competitors

Product name candidates:
- 照片改KB尺寸助手
- 照片改大小助手
- 照片处理助手
- 图片压缩改尺寸

Current best product direction:

**A lightweight photo preprocessing mini program: resize, compress to target KB, change background color, and image-to-PDF.**

Recommended first screen:
- Title: 照片改KB尺寸
- Primary CTA: 上传照片
- Secondary quick actions:
  - 改KB
  - 改尺寸
  - 换底色
  - 图片转PDF
- Trust copy:
  - 本地处理优先
  - 不主动保存上传图片
  - 生成文件可手动保存
- Bottom tabs:
  - 首页
  - 记录
  - 我的

Ad placement principles:
- Banner/native ad below primary tool area or between result/history sections.
- Avoid placing ads before the first upload CTA on the first screen.
- Optional rewarded video for:
  - batch processing
  - high-resolution export
  - removing watermark if watermark exists
  - extra templates/presets
- Basic single-file resize/compress should remain free and fast.

## Evaluation Framework To Keep Using

When choosing features, score each candidate on:

1. Search intent strength
   - Does the keyword imply a concrete task?
2. WeChat fit
   - Is it something users want quickly without installing an app?
3. Solo developer feasibility
   - Can MVP be built with low complexity and low maintenance?
4. Marginal cost
   - Can it run client-side or cheaply server-side?
5. Compliance/IP risk
   - Avoid copyrighted event/IP, official-looking names/assets, gambling, UGC-heavy content, and sensitive regulated domains.
6. Monetization fit
   - Can ads be shown without blocking core task completion?
7. Competitive gap
   - Are existing top mini programs rough enough that a better UX can win?

## Next Research / Deep-Dive Requests

Most useful next screenshots from user, if needed:

1. In "照片修改大小尺寸":
   - Upload a sample image.
   - Show result screen and download/ad flow.
   - Goal: understand if ads appear before export and what controls are required.

2. In "照片换背景底色苍晨":
   - "图片改尺寸" flow.
   - "证件照改KB" flow if visible.
   - "照片换背景" post-upload result flow.
   - Goal: understand processing result UX and feature packaging.

3. In "标准证件照换底色":
   - Click 自定义尺寸 or 修改KB.
   - Goal: see whether this can be adapted into IAA utility without payment/order workflow.

Less necessary now:
- Deep-dive scanner app, unless deciding to pivot into scanning.
- Deep-dive full PDF toolbox, unless deciding to build PDF product.

## Working Conclusion

Do not chase only the biggest hot topic. Prefer strong-intent, low-cost, repeatable utility demand.

The most evidence-supported IAA direction so far is:

**照片改KB/改尺寸/换底色 + 图片转PDF 的轻工具小程序**

Build narrower and cleaner than competitors:
- Better onboarding and first-screen clarity than "照片修改大小尺寸".
- Borrow useful spec library from ID-photo tools.
- Borrow local-processing/history/cache trust patterns from PDF tools.
- Keep scanner/PDF toolbox/paid ID-photo service out of MVP.
