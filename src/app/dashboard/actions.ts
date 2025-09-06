"use server";

import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";
import { db } from "@/lib/firebase.server"; // Use server-side firebase
import { storage } from "@/lib/firebase"; // Keep client-side for some operations if needed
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
    try {
        const parentDocRef = db.collection("parents").doc(userId);
        const parentDocSnap = await parentDocRef.get();

        if (parentDocSnap.exists) {
            return parentDocSnap.data()?.telegramChatId || null;
        }
        
        // This could happen if a child account is logged in. 
        // We'll need a way to link children to parents. For now, we'll check the 'children' collection
        const childDocRef = db.collection("children").doc(userId);
        const childDocSnap = await childDocRef.get();
        if (childDocSnap.exists) {
            const parentId = childDocSnap.data()?.parentId;
            if (parentId) {
                const grandParentDocRef = db.collection("parents").doc(parentId);
                const grandParentDocSnap = await grandParentDocRef.get();
                if (grandParentDocSnap.exists) {
                    return grandParentDocSnap.data()?.telegramChatId || null;
                }
            }
        }
        
        return null;
    } catch (error) {
        console.error("Error getting parent telegram chat ID:", error);
        return null;
    }
}


export async function notifyTelegram(data: UpdateData): Promise<NotifyResult> {
  const { lat, lng, timestamp, imageDataUrl, userId } = data;
  
  if (!userId) {
    return { success: false, error: "User not authenticated." };
  }

  try {
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId = await getParentTelegramChatId(userId);

    if (!telegramBotToken || !telegramChatId) {
      console.error("Telegram bot token or chat ID is not configured or could not be found for user:", userId);
      return { success: false, error: "Telegram configuration missing on server or user not linked." };
    }

    let publicImageUrl: string | null = null;
  
    // 1. Upload Image to Storage if it exists
    // This still needs the client-initialized storage instance
    if (imageDataUrl) {
      const storageRef = ref(storage, `locations/${userId}/${timestamp}.jpg`);
      const snapshot = await uploadString(storageRef, imageDataUrl, "data_url");
      publicImageUrl = await getDownloadURL(snapshot.ref);
    }
    
    // 2. Save location data to Firestore using Admin SDK
    await db.collection("locations").doc(userId).collection("updates").add({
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
    // Return a JSON-serializable error object
    return { success: false, error: error.message || "An unknown error occurred." };
  }
}
