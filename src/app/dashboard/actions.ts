
"use server";

import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getDownloadURL, ref, uploadString } from "firebase/storage";
import { db, storageAdmin } from "@/lib/firebase.server";
import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";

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
  };
}

export async function notifyTelegram(data: UpdateData): Promise<NotifyResult> {
  const { lat, lng, timestamp, imageDataUrl, userId } = data;

  try {
    let imageUrl: string | null = null;
    const date = new Date(timestamp).toISOString().split("T")[0]; // YYYY-MM-DD

    // 1. Upload image to Firebase Storage if it exists
    if (imageDataUrl) {
      // The new server-side initialization requires the gs:// prefix.
      const bucket = storageAdmin.bucket();
      const imageRef = bucket.file(`images/${userId}/${date}/${timestamp}.jpg`);

      await imageRef.save(Buffer.from(imageDataUrl.split(",")[1], 'base64'), {
        metadata: {
          contentType: 'image/jpeg',
        },
      });
      imageUrl = await getDownloadURL(ref(storageAdmin.storage.ref(), imageRef.name));
    }

    // 2. Save location data to Firestore
    const locationDocRef = doc(
      db,
      "users",
      userId,
      "locations",
      `${timestamp}`
    );
    await setDoc(locationDocRef, {
      lat,
      lng,
      timestamp: serverTimestamp(),
      imageUrl,
    });

    // 3. Trigger AI flow for analysis and Telegram notification
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId = process.env.TELEGRAM_CHAT_ID;

    if (!telegramBotToken || !telegramChatId) {
      throw new Error("Telegram configuration missing on server.");
    }
    
    // We pass the data URI directly to the AI flow for analysis.
    // The flow can then use this data URI to show the image in the prompt.
    await analyzeImageAndSend({
      imageUrl: imageDataUrl || "", // Pass the original data URI
      telegramBotToken,
      telegramChatId,
      lat,
      lng,
      timestamp,
    });

    return {
      success: true,
      data: {
        lat,
        lng,
        timestamp,
        imageUrl,
      },
    };
  } catch (error: any) {
    console.error("Error in notifyTelegram server action:", error);
    // Check for specific Firebase Storage error codes
    if (error.code === 'storage/object-not-found' || error.code === 404) {
        return { success: false, error: 'Firebase Storage error: The file or bucket was not found.' };
    }
    // Check for authentication errors
    if (error.code === 'storage/unauthorized' || error.code === 401) {
        return { success: false, error: 'Firebase Storage error: Unauthorized. Check your security rules.' };
    }
    return {
      success: false,
      error: error.message || "An unknown error occurred on the server.",
    };
  }
}
