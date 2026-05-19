const { buildId } = require('./util')

const RECORDS_KEY = 'photo_size_records_v1'
const MAX_RECORDS = 10

function toFiniteNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function toStringValue(value, fallback) {
  return typeof value === 'string' && value ? value : fallback
}

function toOptionalString(value) {
  return typeof value === 'string' ? value : ''
}

function toShallowObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  return Object.assign({}, value)
}

function normalizeRecord(input) {
  input = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const type = toStringValue(input.type, 'unknown')
  const id = typeof input.id === 'string' && input.id ? input.id : buildId(type === 'unknown' ? 'record' : type)

  return {
    id,
    type,
    title: toStringValue(input.title, '处理记录'),
    sourcePath: toOptionalString(input.sourcePath),
    resultPath: toOptionalString(input.resultPath),
    originalBytes: toFiniteNumber(input.originalBytes),
    resultBytes: toFiniteNumber(input.resultBytes),
    width: toFiniteNumber(input.width),
    height: toFiniteNumber(input.height),
    meta: toShallowObject(input.meta),
    createdAt: Number.isFinite(Number(input.createdAt)) ? Number(input.createdAt) : Date.now()
  }
}

function sanitizeRecords(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .filter(record => record && typeof record === 'object' && !Array.isArray(record))
    .map(record => normalizeRecord(record))
    .slice(0, MAX_RECORDS)
}

function prependRecord(records, record) {
  return [normalizeRecord(record)].concat(sanitizeRecords(records)).slice(0, MAX_RECORDS)
}

function removeRecord(records, id) {
  return sanitizeRecords(records).filter(record => record.id !== id)
}

function clearRecords() {
  return []
}

function readRecords() {
  if (typeof wx === 'undefined' || typeof wx.getStorageSync !== 'function') {
    return []
  }

  try {
    return sanitizeRecords(wx.getStorageSync(RECORDS_KEY))
  } catch (error) {
    return []
  }
}

function saveRecords(records) {
  const sanitizedRecords = sanitizeRecords(records)

  if (typeof wx !== 'undefined' && typeof wx.setStorageSync === 'function') {
    try {
      wx.setStorageSync(RECORDS_KEY, sanitizedRecords)
    } catch (error) {
      return sanitizedRecords
    }
  }
  return sanitizedRecords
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
