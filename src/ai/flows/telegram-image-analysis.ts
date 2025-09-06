
'use server';

/**
 * @fileOverview This file is now deprecated as the client sends data directly to Telegram.
 * It is kept for reference but is no longer used in the application flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeImageAndSendInputSchema = z.object({
  imageUrl: z
    .string()
    .describe('The URL of the image to analyze, must be a data URI.'),
  telegramBotToken: z.string().describe('The Telegram bot token.'),
  telegramChatId: z.string().describe('The Telegram chat ID.'),
  lat: z.number().describe('The latitude of the location.'),
  lng: z.number().describe('The longitude of the location.'),
  timestamp: z.number().describe('The timestamp of the update.'),
});
export type AnalyzeImageAndSendInput = z.infer<typeof AnalyzeImageAndSendInputSchema>;

const AnalyzeImageAndSendOutputSchema = z.object({
  sent: z.boolean().describe('Whether the image was sent to Telegram.'),
});
export type AnalyzeImageAndSendOutput = z.infer<typeof AnalyzeImageAndSendOutputSchema>;

// This function is no longer called by the application.
export async function analyzeImageAndSend(input: AnalyzeImageAndSendInput): Promise<AnalyzeImageAndSendOutput> {
    console.warn("analyzeImageAndSend is deprecated and should not be called.");
    return { sent: false };
}
