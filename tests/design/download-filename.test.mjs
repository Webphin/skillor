import test from 'node:test'
import assert from 'node:assert/strict'
import { safeDownloadFilename } from '../../shared/site/download-filename.ts'

test('download filenames cannot inject response headers or filesystem separators', () => {
  assert.equal(safeDownloadFilename('report.csv'), 'report.csv')
  assert.equal(safeDownloadFilename('folder/report.csv'), 'folder_report.csv')
  assert.equal(safeDownloadFilename('..\\private\\file.csv'), '_private_file.csv')
  assert.equal(safeDownloadFilename('bad";name\r\nX-Injected: yes.csv'), 'bad__name__X-Injected_ yes.csv')
  assert.equal(safeDownloadFilename('...'), 'download.txt')
  assert.equal(safeDownloadFilename('CON.txt'), 'download.txt')
  assert.equal(safeDownloadFilename('  worksheet  .csv  '), 'worksheet  .csv')
  assert.ok(safeDownloadFilename('a'.repeat(500)).length <= 180)
  assert.match(safeDownloadFilename('résumé.csv'), /^[A-Za-z0-9._ -]+$/)
})
