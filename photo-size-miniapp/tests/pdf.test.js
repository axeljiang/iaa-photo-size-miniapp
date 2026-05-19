const assert = require('assert')
const { escapePdfText, buildPdfFromJpegs } = require('../utils/pdf')

function pdfText(pdf) {
  return Buffer.from(pdf).toString('latin1')
}

function assertXrefIntegrity(pdf) {
  const text = pdfText(pdf)
  const xrefOffset = text.indexOf('xref\n')
  const startxrefMarker = 'startxref\n'
  const startxrefOffset = text.indexOf(startxrefMarker)
  const declaredXrefOffset = Number(text.slice(startxrefOffset + startxrefMarker.length).split('\n')[0])
  const lines = text.slice(xrefOffset).split('\n')
  const count = Number(lines[1].split(' ')[1])

  assert.ok(xrefOffset > 0)
  assert.strictEqual(declaredXrefOffset, xrefOffset)

  for (let objectNumber = 1; objectNumber < count; objectNumber += 1) {
    const offset = Number(lines[2 + objectNumber].slice(0, 10))
    assert.ok(text.slice(offset, offset + 20).startsWith(`${objectNumber} 0 obj`))
  }
}

assert.strictEqual(escapePdfText('a(b)c\\d'), 'a\\(b\\)c\\\\d')

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xd9])
const pdf = buildPdfFromJpegs([
  { bytes: jpegBytes, width: 100, height: 200 },
  { bytes: jpegBytes, width: 200, height: 100 }
])

const text = pdfText(pdf)
assert.ok(text.startsWith('%PDF-1.3'))
assert.ok(text.includes('/Type /Page'))
assert.ok(text.includes('/Subtype /Image'))
assert.ok(text.includes('/Filter /DCTDecode'))
assert.ok(text.includes('/Count 2'))
assert.ok(text.includes('%%EOF'))
assertXrefIntegrity(pdf)

assert.throws(() => buildPdfFromJpegs([]), /至少需要一张图片/)
assert.throws(() => buildPdfFromJpegs([{ bytes: jpegBytes, width: 0, height: 100 }]), /图片尺寸无效/)
assert.throws(() => buildPdfFromJpegs([{ bytes: [], width: 100, height: 100 }]), /图片数据无效/)
assert.throws(() => buildPdfFromJpegs([{ bytes: [0x89, 0x50, 0x4e, 0x47], width: 100, height: 100 }]), /JPEG/)
assert.throws(() => buildPdfFromJpegs([{ bytes: [-1, 300, 1.5, 0xff], width: 100, height: 100 }]), /图片数据无效/)

const arrayBufferPdf = buildPdfFromJpegs([
  { bytes: jpegBytes.buffer.slice(jpegBytes.byteOffset, jpegBytes.byteOffset + jpegBytes.byteLength), width: 100, height: 100 }
])
assert.ok(arrayBufferPdf instanceof Uint8Array)
assertXrefIntegrity(arrayBufferPdf)

const bytesWithOffset = new Uint8Array([0, 1, 0xff, 0xd8, 0xff, 0xd9, 2, 3])
const viewPdf = buildPdfFromJpegs([
  { bytes: new DataView(bytesWithOffset.buffer, 2, 4), width: 100, height: 100 },
  { bytes: new Uint8Array(bytesWithOffset.buffer, 2, 4), width: 100, height: 100 },
  { bytes: Buffer.from([9, 0xff, 0xd8, 0xff, 0xd9, 8]).subarray(1, 5), width: 100, height: 100 }
])
assertXrefIntegrity(viewPdf)

console.log('pdf tests passed')
