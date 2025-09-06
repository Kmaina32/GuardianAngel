"use server";

import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";
import { telegramConfig } from "@/config";
import { db, storage } from "@/lib/firebase";
import { addDoc, collection, doc, getDoc } from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";

interface UpdateData {
  lat: number;
  lng: number;
  timestamp: number;
  imageDataUrl: string | null;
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

async function getParentTelegramChatId(userId: string): Promise<string | null> {
    // There isn't a direct link from child to parent in the current structure.
    // Assuming for now the logged-in user IS the parent for testing,
    // or that we can find the parent relationship.
    // Let's check if the current user is a parent.
    const parentDocRef = doc(db, "parents", userId);
    const parentDocSnap = await getDoc(parentDocRef);

    if (parentDocSnap.exists()) {
        return parentDocSnap.data()?.telegramChatId || null;
    }
    
    // In a real app, you'd have a way to link a child account to a parent account.
    // For now, we'll return null if the logged-in user isn't a parent.
    return null;
}


export async function notifyTelegram(data: UpdateData): Promise<NotifyResult> {
  const { lat, lng, timestamp, imageDataUrl, userId } = data;
  
  if (!userId) {
    return { success: false, error: "User not authenticated." };
  }

  const telegramBotToken = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;
  const telegramChatId = await getParentTelegramChatId(userId);


  if (!telegramBotToken || !telegramChatId) {
    console.error("Telegram bot token or chat ID is not configured or could not be found.");
    return { success: false, error: "Telegram configuration missing on server." };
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
      telegramBotToken: telegramBotToken,
      telegramChatId: telegramChatId,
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
