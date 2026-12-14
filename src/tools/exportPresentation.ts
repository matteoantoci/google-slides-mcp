import { createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { EXPORT_MIME_TYPES, ExportPresentationArgsSchema, type ExportPresentationArgs } from '../schemas.js';
import type { GoogleClients, ToolModule } from '../utils/tool.js';

const handler = async ({ drive }: GoogleClients, args: ExportPresentationArgs): Promise<unknown> => {
  const mimeType = EXPORT_MIME_TYPES[args.format];
  const response = await drive.files.export({ fileId: args.presentationId, mimeType }, { responseType: 'stream' });
  await pipeline(response.data, createWriteStream(args.outputPath, { flags: 'wx' }));
  const { size } = await stat(args.outputPath);
  return { path: args.outputPath, mimeType, bytes: size };
};

export const exportPresentation: ToolModule<ExportPresentationArgs> = {
  name: 'export_presentation',
  schema: ExportPresentationArgsSchema,
  handler,
  descriptor: {
    description:
      'Export a presentation to a local file as PDF, PPTX, ODP, or plain text. Refuses to overwrite an existing file.',
  },
};
