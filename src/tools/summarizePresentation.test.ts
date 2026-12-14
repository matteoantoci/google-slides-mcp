import { google, type slides_v1 } from 'googleapis';
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { summarizePresentation } from './summarizePresentation.js';

const textElements = (...runs: string[]): slides_v1.Schema$TextElement[] =>
  runs.map((content) => ({ textRun: { content } }));

const shape = (...runs: string[]): slides_v1.Schema$PageElement => ({
  shape: { text: { textElements: textElements(...runs) } },
});

const table = (...rows: string[][]): slides_v1.Schema$PageElement => ({
  table: {
    tableRows: rows.map((cells) => ({
      tableCells: cells.map((content) => ({ text: { textElements: textElements(content) } })),
    })),
  },
});

const summarize = async (presentation: slides_v1.Schema$Presentation, includeNotes?: boolean) => {
  const slides = google.slides({ version: 'v1' });
  const get = mock.method(slides.presentations, 'get', async () => ({ data: presentation }));
  const summary = await summarizePresentation.handler(
    { slides, drive: google.drive({ version: 'v3' }) },
    {
      presentationId: 'deck-1',
      ...(includeNotes === undefined ? {} : { include_notes: includeNotes }),
    }
  );
  return { summary, get };
};

const deckWithNotes: slides_v1.Schema$Presentation = {
  title: 'Roadmap',
  revisionId: 'rev-7',
  slides: [
    {
      objectId: 's1',
      pageElements: [shape('Q1 goals\n', '  ', 'Ship tests\n')],
      slideProperties: { notesPage: { pageElements: [shape('Say hello\n')] } },
    },
  ],
};

await test('returns an empty summary for a presentation with no slides', async () => {
  const { summary } = await summarize({ title: 'Blank', slides: [] });
  assert.deepEqual(summary, {
    title: 'Blank',
    slideCount: 0,
    summary: 'This presentation contains no slides.',
  });
});

await test('falls back to a default title and slide id', async () => {
  const { summary } = await summarize({ slides: [{ pageElements: [shape('Hi')] }] });
  assert.deepEqual(summary, {
    title: 'Untitled Presentation',
    slideCount: 1,
    lastModified: 'Unknown',
    slides: [{ slideNumber: 1, slideId: 'slide_1', content: 'Hi' }],
  });
});

await test('extracts table cell text after shape text, row by row', async () => {
  const { summary } = await summarize({
    title: 'Pricing',
    revisionId: 'rev-1',
    slides: [
      {
        objectId: 's1',
        pageElements: [shape('Plans'), table(['Free', '$0']), table(['Pro', '$20'], ['Team', '$30'])],
      },
    ],
  });
  assert.deepEqual(summary, {
    title: 'Pricing',
    slideCount: 1,
    lastModified: 'Revision rev-1',
    slides: [{ slideNumber: 1, slideId: 's1', content: 'Plans Free $0 Pro $20 Team $30' }],
  });
});

await test('includes speaker notes when include_notes is true', async () => {
  const { summary } = await summarize(deckWithNotes, true);
  assert.deepEqual(summary, {
    title: 'Roadmap',
    slideCount: 1,
    lastModified: 'Revision rev-7',
    slides: [{ slideNumber: 1, slideId: 's1', content: 'Q1 goals Ship tests', notes: 'Say hello' }],
  });
});

await test('omits speaker notes when include_notes is false or missing', async () => {
  const expected = {
    title: 'Roadmap',
    slideCount: 1,
    lastModified: 'Revision rev-7',
    slides: [{ slideNumber: 1, slideId: 's1', content: 'Q1 goals Ship tests' }],
  };
  assert.deepEqual((await summarize(deckWithNotes, false)).summary, expected);
  assert.deepEqual((await summarize(deckWithNotes)).summary, expected);
});

await test('omits the notes key when the notes page has no text', async () => {
  const { summary } = await summarize(
    {
      title: 'Quiet',
      slides: [{ objectId: 's1', pageElements: [shape('Body')], slideProperties: { notesPage: { pageElements: [] } } }],
    },
    true
  );
  assert.deepEqual(summary, {
    title: 'Quiet',
    slideCount: 1,
    lastModified: 'Unknown',
    slides: [{ slideNumber: 1, slideId: 's1', content: 'Body' }],
  });
});

await test('asks the API for the presentation id from the arguments', async () => {
  const { get } = await summarize({ slides: [] });
  assert.equal(get.mock.callCount(), 1);
  assert.partialDeepStrictEqual(get.mock.calls[0]?.arguments[0], { presentationId: 'deck-1' });
});
