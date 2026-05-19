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

  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  }

  if (Array.isArray(value)) {
    value.forEach((item) => {
      if (!Number.isInteger(item) || item < 0 || item > 255) {
        throw new Error('图片数据无效')
      }
    })
    return new Uint8Array(value)
  }

  throw new Error('图片数据无效')
}

function asciiBytes(text) {
  const output = new Uint8Array(text.length)
  for (let index = 0; index < text.length; index += 1) {
    output[index] = text.charCodeAt(index) & 0xff
  }
  return output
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

function normalizeDimension(value) {
  const dimension = Math.round(Number(value))
  if (!Number.isFinite(dimension) || dimension <= 0) {
    throw new Error('图片尺寸无效')
  }
  return dimension
}

function normalizeImage(image) {
  const width = normalizeDimension(image && image.width)
  const height = normalizeDimension(image && image.height)
  const bytes = toBytes(image && image.bytes)

  if (!bytes.length) {
    throw new Error('图片数据无效')
  }

  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    throw new Error('JPEG 图片数据无效')
  }

  return { bytes, width, height }
}

function makeStreamObject(number, chunks) {
  return {
    number,
    bytes: concatBytes(chunks)
  }
}

function buildPdfFromJpegs(images) {
  if (!Array.isArray(images) || !images.length) {
    throw new Error('至少需要一张图片')
  }

  const pages = []
  const objects = []

  images.map(normalizeImage).forEach((image, index) => {
    const pageNumber = 3 + index * 3
    const contentNumber = pageNumber + 1
    const imageNumber = pageNumber + 2
    const imageName = `Im${index + 1}`

    pages.push(`${pageNumber} 0 R`)
    objects.push({
      number: pageNumber,
      bytes: asciiBytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${image.width} ${image.height}] /Resources << /XObject << /${imageName} ${imageNumber} 0 R >> >> /Contents ${contentNumber} 0 R >>`)
    })

    const content = `q\n${image.width} 0 0 ${image.height} 0 0 cm\n/${imageName} Do\nQ\n`
    const contentBytes = asciiBytes(content)
    objects.push(makeStreamObject(contentNumber, [
      asciiBytes(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      asciiBytes('endstream')
    ]))

    objects.push(makeStreamObject(imageNumber, [
      asciiBytes(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>\nstream\n`),
      image.bytes,
      asciiBytes('\nendstream')
    ]))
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
  const chunks = []
  const offsets = [0]
  let position = 0

  function push(chunk) {
    chunks.push(chunk)
    position += chunk.length
  }

  push(asciiBytes('%PDF-1.3\n'))

  ordered.forEach((object) => {
    offsets[object.number] = position
    push(asciiBytes(`${object.number} 0 obj\n`))
    push(object.bytes)
    push(asciiBytes('\nendobj\n'))
  })

  const xrefOffset = position
  const maxObject = ordered[ordered.length - 1].number
  let xref = `xref\n0 ${maxObject + 1}\n0000000000 65535 f \n`

  for (let index = 1; index <= maxObject; index += 1) {
    xref += `${String(offsets[index] || 0).padStart(10, '0')} 00000 n \n`
  }

  xref += `trailer\n<< /Size ${maxObject + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  push(asciiBytes(xref))

  return concatBytes(chunks)
}

module.exports = {
  escapePdfText,
  buildPdfFromJpegs
}
