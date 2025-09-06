'use server';

/**
 * @fileOverview Analyzes an image and decides whether to send it to Telegram based on its content.
 *
 * - analyzeImageAndSend - A function that handles the image analysis and sending decision.
 * - AnalyzeImageAndSendInput - The input type for the analyzeImageAndSend function.
 * - AnalyzeImageAndSendOutput - The return type for the analyzeImageAndSend function.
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

export async function analyzeImageAndSend(input: AnalyzeImageAndSendInput): Promise<AnalyzeImageAndSendOutput> {
  return analyzeImageAndSendFlow(input);
}

const analyzeImagePrompt = ai.definePrompt({
  name: 'analyzeImagePrompt',
  input: {schema: AnalyzeImageAndSendInputSchema},
  prompt: `You are an AI assistant helping a parent monitor their child's safety.
  You will receive an image, location data, and timestamp.
  Your task is to analyze the image and determine if it contains anything alarming that the parent should be notified about immediately.

  Consider the following factors:
  - Presence of dangerous objects or situations (e.g., weapons, drugs, unsafe environments).
  - Signs of distress or harm to the child.
  - Inappropriate or suspicious activity.

  If the image contains anything alarming, respond with 'ALARM'. Otherwise, respond with 'SAFE'.

  Image: {{media url=imageUrl}}
  Location: Latitude: {{{lat}}}, Longitude: {{{lng}}}
  Timestamp: {{{timestamp}}}
  
  Respond only with 'ALARM' or 'SAFE'.`,
});

const sendMessage = ai.defineTool({
  name: 'sendMessage',
  description: 'Sends a message to a Telegram chat.',
  inputSchema: z.object({
    telegramBotToken: z.string().describe('The Telegram bot token.'),
    telegramChatId: z.string().describe('The Telegram chat ID.'),
    text: z.string().describe('The text of the message to send.'),
  }),
  outputSchema: z.void(),
}, async (input) => {
  const {telegramBotToken, telegramChatId, text} = input;
  const telegramApiUrl = `https://api.telegram.org/bot${telegramBotToken}/sendMessage`;

  const response = await fetch(telegramApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chat_id: telegramChatId,
      text: text,
    }),
  });

  if (!response.ok) {
    console.error('Error sending message to Telegram:', response.status, response.statusText);
    throw new Error(`Failed to send message to Telegram: ${response.status} ${response.statusText}`);
  }
});

const sendPhoto = ai.defineTool({
  name: 'sendPhoto',
  description: 'Sends a photo to a Telegram chat.',
  inputSchema: z.object({
    telegramBotToken: z.string().describe('The Telegram bot token.'),
    telegramChatId: z.string().describe('The Telegram chat ID.'),
    photoUrl: z.string().describe('The URL of the photo to send, must be a data URI.'),
  }),
  outputSchema: z.void(),
}, async (input) => {
  const {telegramBotToken, telegramChatId, photoUrl} = input;
  // Ensure photoUrl is a valid data URI
  if (!photoUrl.startsWith('data:image/')) {
    // If it's not a data URI, we can't send it directly.
    // For this app, we expect it to always be a data URI.
    console.error('sendPhoto tool received an invalid photoUrl (not a data URI)');
    return; 
  }
  const telegramApiUrl = `https://api.telegram.org/bot${telegramBotToken}/sendPhoto`;

  const formData = new FormData();
  formData.append('chat_id', telegramChatId);

  const base64ImageContent = photoUrl.split(',')[1];
  const imageBuffer = Buffer.from(base64ImageContent, 'base64');
  // Use Blob which is available in Node.js >= 15.7.0 and browsers
  const imageBlob = new Blob([imageBuffer], { type: 'image/jpeg' });
  formData.append('photo', imageBlob, 'photo.jpg');

  const response = await fetch(telegramApiUrl, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Error sending photo to Telegram:', response.status, response.statusText, errorBody);
    throw new Error(`Failed to send photo to Telegram: ${response.status} ${response.statusText}`);
  }
});

const analyzeImageAndSendFlow = ai.defineFlow(
  {
    name: 'analyzeImageAndSendFlow',
    inputSchema: AnalyzeImageAndSendInputSchema,
    outputSchema: AnalyzeImageAndSendOutputSchema,
  },
  async input => {
    const {imageUrl, telegramBotToken, telegramChatId, lat, lng, timestamp} = input;
    
    const locationLink = `https://maps.google.com/?q=${lat},${lng}`;
    const messageText = `Location update: ${new Date(timestamp).toLocaleString()}\nCoordinates: ${locationLink}`;

    // If there's no image, just send the location update.
    if (!imageUrl) {
        await sendMessage({
            telegramBotToken: telegramBotToken,
            telegramChatId: telegramChatId,
            text: messageText,
        });
        return {sent: true};
    }

    const analysisResult = await analyzeImagePrompt(input);

    if (analysisResult.output === 'ALARM') {
      await sendMessage({
        telegramBotToken: telegramBotToken,
        telegramChatId: telegramChatId,
        text: `ALARM: ${messageText} - Image contains potentially alarming content. Please check immediately.`,
      });
      await sendPhoto({
        telegramBotToken: telegramBotToken,
        telegramChatId: telegramChatId,
        photoUrl: imageUrl,
      });
      return {sent: true};
    } else {
      await sendMessage({
        telegramBotToken: telegramBotToken,
        telegramChatId: telegramChatId,
        text: messageText,
      });
      await sendPhoto({
        telegramBotToken: telegramBotToken,
        telegramChatId: telegramChatId,
        photoUrl: imageUrl,
      });
      return {sent: true};
    }
  }
);
