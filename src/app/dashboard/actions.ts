"use server";

import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";
import { telegramConfig } from "@/config";

interface UpdateData {
  lat: number;
  lng: number;
  timestamp: number;
  imageUrl: string | null;
}

export async function notifyTelegram(data: UpdateData) {
  if (!telegramConfig.botToken || !telegramConfig.chatId) {
    console.error("Telegram bot token or chat ID is not configured.");
    return { success: false, error: "Telegram configuration missing on server." };
  }

  try {
    const result = await analyzeImageAndSend({
      imageUrl: data.imageUrl || "", // Flow expects a string, can be empty
      telegramBotToken: telegramConfig.botToken,
      telegramChatId: telegramConfig.chatId,
      lat: data.lat,
      lng: data.lng,
      timestamp: data.timestamp,
    });
    return { success: result.sent };
  } catch (error: any) {
    console.error("Error in notifyTelegram server action:", error);
    return { success: false, error: error.message };
  }
}
