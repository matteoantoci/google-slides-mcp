import { google } from 'googleapis';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { mock, test } from 'node:test';
import { exportPresentation } from './exportPresentation.js';

const PDF_BYTES = Buffer.from('%PDF-1.7 fake deck');

const exportTo = async (input: Record<string, unknown>) => {
  const drive = google.drive({ version: 'v3' });
  const exportMock = mock.method(drive.files, 'export', async () => ({ data: Readable.from([PDF_BYTES]) }));
  const args = exportPresentation.schema.parse({ presentationId: 'deck-1', ...input });
  const result = await exportPresentation.handler({ slides: google.slides({ version: 'v1' }), drive }, args);
  return { result, exportMock };
};

const dir = await mkdtemp(join(tmpdir(), 'export-presentation-'));

await test('writes a PDF by default and returns its path and size', async () => {
  const outputPath = join(dir, 'deck.pdf');
  const { result, exportMock } = await exportTo({ outputPath });
  assert.deepEqual(result, { path: outputPath, mimeType: 'application/pdf', bytes: PDF_BYTES.length });
  assert.deepEqual(await readFile(outputPath), PDF_BYTES);
  assert.partialDeepStrictEqual(exportMock.mock.calls[0]?.arguments[0], {
    fileId: 'deck-1',
    mimeType: 'application/pdf',
  });
});

await test('asks Drive for the MIME type of the chosen format', async () => {
  const { exportMock } = await exportTo({ outputPath: join(dir, 'deck.pptx'), format: 'pptx' });
  assert.partialDeepStrictEqual(exportMock.mock.calls[0]?.arguments[0], {
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
});

await test('refuses to overwrite an existing file', async () => {
  const outputPath = join(dir, 'existing.pdf');
  await writeFile(outputPath, 'keep me');
  await assert.rejects(exportTo({ outputPath }), { code: 'EEXIST' });
  assert.equal(await readFile(outputPath, 'utf8'), 'keep me');
});

await test('rejects a relative output path', () => {
  const parsed = exportPresentation.schema.safeParse({ presentationId: 'deck-1', outputPath: 'deck.pdf' });
  assert.equal(parsed.success, false);
});

await test('rejects an unknown format', () => {
  const parsed = exportPresentation.schema.safeParse({
    presentationId: 'deck-1',
    outputPath: join(dir, 'deck.png'),
    format: 'png',
  });
  assert.equal(parsed.success, false);
});

await rm(dir, { recursive: true });
