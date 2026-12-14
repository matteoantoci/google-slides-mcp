import { isAbsolute } from 'node:path';
import { z } from 'zod';

export const CreatePresentationArgsSchema = z.object({
  title: z.string().min(1, { error: '"title" (string) is required.' }),
});
export type CreatePresentationArgs = z.infer<typeof CreatePresentationArgsSchema>;

export const GetPresentationArgsSchema = z.object({
  presentationId: z.string().min(1, { error: '"presentationId" (string) is required.' }),
  fields: z.string().optional(),
});
export type GetPresentationArgs = z.infer<typeof GetPresentationArgsSchema>;

export const BatchUpdatePresentationArgsSchema = z.object({
  presentationId: z.string().min(1, { error: '"presentationId" (string) is required.' }),
  requests: z.array(z.unknown()).min(1, { error: '"requests" (array) is required.' }),
  writeControl: z.unknown().optional(),
});
export type BatchUpdatePresentationArgs = z.infer<typeof BatchUpdatePresentationArgsSchema>;

export const GetPageArgsSchema = z.object({
  presentationId: z.string().min(1, { error: '"presentationId" (string) is required.' }),
  pageObjectId: z.string().min(1, { error: '"pageObjectId" (string) is required.' }),
});
export type GetPageArgs = z.infer<typeof GetPageArgsSchema>;

export const EXPORT_MIME_TYPES = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odp: 'application/vnd.oasis.opendocument.presentation',
  txt: 'text/plain',
} as const;

export const ExportPresentationArgsSchema = z.object({
  presentationId: z.string().min(1, { error: '"presentationId" (string) is required.' }),
  format: z.enum(['pdf', 'pptx', 'odp', 'txt']).default('pdf'),
  outputPath: z.string().refine(isAbsolute, { error: '"outputPath" must be an absolute file path.' }),
});
export type ExportPresentationArgs = z.infer<typeof ExportPresentationArgsSchema>;

export const SummarizePresentationArgsSchema = z.object({
  presentationId: z.string().min(1, { error: '"presentationId" (string) is required.' }),
  include_notes: z.boolean().optional(),
});
export type SummarizePresentationArgs = z.infer<typeof SummarizePresentationArgsSchema>;
