'use server';

/**
 * @fileOverview Summarizes location data for a given user and date.
 *
 * - summarizeLocationData - A function that summarizes location data.
 * - SummarizeLocationDataInput - The input type for the summarizeLocationData function.
 * - SummarizeLocationDataOutput - The return type for the summarizeLocationData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeLocationDataInputSchema = z.object({
  userId: z.string().describe('The ID of the user whose location data to summarize.'),
  date: z.string().describe('The date for which to summarize location data (YYYY-MM-DD).'),
  locations: z.array(
    z.object({
      lat: z.number(),
      lng: z.number(),
      timestamp: z.number(),
      imageUrl: z.string().optional(),
    })
  ).describe('An array of location data objects for the specified user and date.'),
});
export type SummarizeLocationDataInput = z.infer<typeof SummarizeLocationDataInputSchema>;

const SummarizeLocationDataOutputSchema = z.object({
  summary: z.string().describe('A summary of the user\'s location data for the specified date.'),
});
export type SummarizeLocationDataOutput = z.infer<typeof SummarizeLocationDataOutputSchema>;

export async function summarizeLocationData(input: SummarizeLocationDataInput): Promise<SummarizeLocationDataOutput> {
  return summarizeLocationDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeLocationDataPrompt',
  input: {schema: SummarizeLocationDataInputSchema},
  output: {schema: SummarizeLocationDataOutputSchema},
  prompt: `You are an AI assistant helping a parent understand their child\'s movements for a specific date.

  Given the following location data, provide a concise summary of the child\'s activities and movements for the date.  Focus on key locations and approximate times spent at each.

  User ID: {{{userId}}}
  Date: {{{date}}}

  Location Data:
  {{#each locations}}
    - Timestamp: {{timestamp}}, Latitude: {{lat}}, Longitude: {{lng}}{{#if imageUrl}}, Image URL: {{imageUrl}}{{/if}}
  {{/each}}
  `,
});

const summarizeLocationDataFlow = ai.defineFlow(
  {
    name: 'summarizeLocationDataFlow',
    inputSchema: SummarizeLocationDataInputSchema,
    outputSchema: SummarizeLocationDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
