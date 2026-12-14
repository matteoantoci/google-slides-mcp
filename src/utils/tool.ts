import type { drive_v3, slides_v1 } from 'googleapis';
import type { z } from 'zod';

export type ToolDescriptor = {
  description: string;
};

export type GoogleClients = {
  slides: slides_v1.Slides;
  drive: drive_v3.Drive;
};

export type ToolModule<T> = {
  name: string;
  descriptor: ToolDescriptor;
  schema: z.ZodType<T>;
  handler: (clients: GoogleClients, parsedArgs: T) => Promise<unknown>;
};
