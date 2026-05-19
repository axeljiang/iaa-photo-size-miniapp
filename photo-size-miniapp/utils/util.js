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
  const value = Number(bytes)

  if (!Number.isFinite(value) || value <= 0) {
    return '0KB'
  }

  if (value >= 1024 * 1024) {
    const mb = value / 1024 / 1024
    return `${trimNumber(mb)}MB`
  }

  const kb = value / 1024
  return `${trimNumber(kb)}KB`
}

function trimNumber(value) {
  const rounded = Math.round(value * 10) / 10
  return String(rounded)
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
