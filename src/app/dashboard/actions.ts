"use server";

import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";
import { telegramConfig } from "@/config";
import { db, storage } from "@/lib/firebase";
import { addDoc, collection } from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

interface UpdateData {
  lat: number;
  lng: number;
  timestamp: number;
  imageDataUrl: string | null; // Changed from imageUrl to imageDataUrl
  userId: string;
}

interface NotifyResult {
  success: boolean;
  error?: string;
  data?: {
    lat: number;
    lng: number;
    timestamp: number;
    imageUrl: string | null;
  }
}

export async function notifyTelegram(data: UpdateData): Promise<NotifyResult> {
  const { lat, lng, timestamp, imageDataUrl, userId } = data;

  if (!telegramConfig.botToken || !telegramConfig.chatId) {
    console.error("Telegram bot token or chat ID is not configured.");
    return { success: false, error: "Telegram configuration missing on server." };
  }
  
  if (!userId) {
    return { success: false, error: "User not authenticated." };
  }

  let publicImageUrl: string | null = null;
  try {
    // 1. Upload Image to Storage if it exists
    if (imageDataUrl) {
      const storageRef = ref(storage, `locations/${userId}/${timestamp}.jpg`);
      const snapshot = await uploadString(storageRef, imageDataUrl, "data_url");
      publicImageUrl = await getDownloadURL(snapshot.ref);
    }
    
    // 2. Save location data to Firestore
    await addDoc(collection(db, "locations", userId, "updates"), {
      lat,
      lng,
      timestamp,
      imageUrl: publicImageUrl,
    });

    // 3. Analyze and send notification to Telegram
    const result = await analyzeImageAndSend({
      imageUrl: imageDataUrl || "", // Pass the data URI to the flow
      telegramBotToken: telegramConfig.botToken,
      telegramChatId: telegramConfig.chatId,
      lat: lat,
      lng: lng,
      timestamp: timestamp,
    });

    if (!result.sent) {
        throw new Error("AI flow failed to send notification.");
    }
    
    return { 
      success: true,
      data: { lat, lng, timestamp, imageUrl: publicImageUrl }
    };

  } catch (error: any) {
    console.error("Error in notifyTelegram server action:", error);
    return { success: false, error: error.message };
  }
}
