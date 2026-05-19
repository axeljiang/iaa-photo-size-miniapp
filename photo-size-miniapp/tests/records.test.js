const assert = require('assert')
const {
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

const defaultRecord = normalizeRecord()
assert.strictEqual(defaultRecord.type, 'unknown')
assert.strictEqual(defaultRecord.title, '处理记录')
assert.strictEqual(defaultRecord.sourcePath, '')
assert.strictEqual(defaultRecord.resultPath, '')
assert.strictEqual(defaultRecord.originalBytes, 0)
assert.strictEqual(defaultRecord.resultBytes, 0)
assert.strictEqual(defaultRecord.width, 0)
assert.strictEqual(defaultRecord.height, 0)
assert.strictEqual(typeof defaultRecord.id, 'string')

const nullRecord = normalizeRecord(null)
assert.strictEqual(nullRecord.type, 'unknown')
assert.strictEqual(nullRecord.title, '处理记录')
assert.strictEqual(nullRecord.originalBytes, 0)

const zeroCreatedAt = normalizeRecord({ id: 'zero', createdAt: 0 })
assert.strictEqual(zeroCreatedAt.createdAt, 0)

const metaRecord = normalizeRecord({
  id: 'meta',
  meta: { targetKb: 20, targetMet: false, quality: 28 }
})
assert.deepStrictEqual(metaRecord.meta, { targetKb: 20, targetMet: false, quality: 28 })

const badMetaRecord = normalizeRecord({ id: 'bad-meta', meta: 'not-object' })
assert.deepStrictEqual(badMetaRecord.meta, {})

const numericRecord = normalizeRecord({
  id: 'numeric',
  originalBytes: NaN,
  resultBytes: Infinity,
  width: '100',
  height: 'bad'
})
assert.strictEqual(numericRecord.originalBytes, 0)
assert.strictEqual(numericRecord.resultBytes, 0)
assert.strictEqual(numericRecord.width, 100)
assert.strictEqual(numericRecord.height, 0)

const badStringRecord = normalizeRecord({
  id: {},
  type: [],
  title: {},
  sourcePath: {},
  resultPath: []
})
assert.strictEqual(typeof badStringRecord.id, 'string')
assert.notStrictEqual(badStringRecord.id, '[object Object]')
assert.strictEqual(badStringRecord.type, 'unknown')
assert.strictEqual(badStringRecord.title, '处理记录')
assert.strictEqual(badStringRecord.sourcePath, '')
assert.strictEqual(badStringRecord.resultPath, '')

const originalWx = global.wx
let storedValue
let savedKey
let savedValue

try {
global.wx = {
  getStorageSync(key) {
    assert.strictEqual(key, RECORDS_KEY)
    return storedValue
  },
  setStorageSync(key, value) {
    savedKey = key
    savedValue = value
  }
}

storedValue = { malformed: true }
assert.deepStrictEqual(readRecords(), [])

storedValue = [null, 'bad', { id: 'ok', title: 'A', createdAt: 0 }]
const sanitizedRead = readRecords()
assert.strictEqual(sanitizedRead.length, 1)
assert.strictEqual(sanitizedRead[0].id, 'ok')
assert.strictEqual(sanitizedRead[0].title, 'A')
assert.strictEqual(sanitizedRead[0].createdAt, 0)

storedValue = [null, 'bad', { id: 'keep', createdAt: 0 }, { id: 'remove', createdAt: 1 }]
assert.doesNotThrow(() => deleteRecord('remove'))
assert.strictEqual(savedKey, RECORDS_KEY)
assert.strictEqual(savedValue.length, 1)
assert.strictEqual(savedValue[0].id, 'keep')
assert.strictEqual(savedValue[0].createdAt, 0)

const dirtyRecords = [null, 'bad'].concat(Array.from({ length: 11 }).map((_, index) => ({
  id: `save-${index}`,
  title: `Save ${index}`,
  createdAt: index
})))
const savedRecords = saveRecords(dirtyRecords)
assert.strictEqual(savedKey, RECORDS_KEY)
assert.strictEqual(savedRecords.length, MAX_RECORDS)
assert.deepStrictEqual(savedValue, savedRecords)
assert.strictEqual(savedRecords[0].id, 'save-0')
assert.strictEqual(savedRecords[0].createdAt, 0)
assert.strictEqual(savedRecords[9].id, 'save-9')

global.wx = {}
assert.deepStrictEqual(readRecords(), [])
const missingSetSavedRecords = saveRecords([{ id: 'missing-set', createdAt: 0 }])
assert.strictEqual(missingSetSavedRecords.length, 1)
assert.strictEqual(missingSetSavedRecords[0].id, 'missing-set')
assert.strictEqual(missingSetSavedRecords[0].createdAt, 0)

global.wx = {
  getStorageSync() {
    throw new Error('read failed')
  },
  setStorageSync() {
    throw new Error('write failed')
  }
}
assert.deepStrictEqual(readRecords(), [])
const throwingSetSavedRecords = saveRecords([{ id: 'throwing-set', createdAt: 0 }])
assert.strictEqual(throwingSetSavedRecords.length, 1)
assert.strictEqual(throwingSetSavedRecords[0].id, 'throwing-set')
assert.strictEqual(throwingSetSavedRecords[0].createdAt, 0)

storedValue = [null, 'bad', { id: 'older', title: 'Older', createdAt: 0 }]
savedKey = ''
savedValue = null
global.wx = {
  getStorageSync(key) {
    assert.strictEqual(key, RECORDS_KEY)
    return storedValue
  },
  setStorageSync(key, value) {
    savedKey = key
    savedValue = value
    storedValue = value
  }
}

const addedRecords = addRecord({
  id: 'newest',
  title: 'Newest',
  originalBytes: NaN,
  width: '100',
  height: 'bad',
  createdAt: 1
})
assert.strictEqual(savedKey, RECORDS_KEY)
assert.deepStrictEqual(savedValue, addedRecords)
assert.strictEqual(addedRecords.length, 2)
assert.strictEqual(addedRecords[0].id, 'newest')
assert.strictEqual(addedRecords[0].originalBytes, 0)
assert.strictEqual(addedRecords[0].width, 100)
assert.strictEqual(addedRecords[0].height, 0)
assert.strictEqual(addedRecords[1].id, 'older')
assert.strictEqual(addedRecords[1].createdAt, 0)

const clearedStoredRecords = clearStoredRecords()
assert.deepStrictEqual(clearedStoredRecords, [])
assert.strictEqual(savedKey, RECORDS_KEY)
assert.deepStrictEqual(savedValue, [])
} finally {
  if (originalWx === undefined) {
    delete global.wx
  } else {
    global.wx = originalWx
  }
}

console.log('records tests passed')
