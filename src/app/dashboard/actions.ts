"use server";

import { analyzeImageAndSend } from "@/ai/flows/telegram-image-analysis";
import { db } from "@/lib/firebase.server"; // Use server-side firebase
import { storageAdmin } from "@/lib/firebase.server";
import { Readable } from "stream";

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


export async function notifyTelegram(data: UpdateData): Promise<NotifyResult> {
  const { lat, lng, timestamp, imageDataUrl, userId } = data;
  
  if (!userId) {
    return { success: false, error: "User not authenticated." };
  }

  try {
    const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId = process.env.TELEGRAM_CHAT_ID;

    if (!telegramBotToken || !telegramChatId) {
      console.error("Telegram bot token or chat ID is not configured on the server.");
      return { success: false, error: "Telegram configuration missing on server." };
    }

    let publicImageUrl: string | null = null;
  
    // 1. Upload Image to Storage if it exists
    if (imageDataUrl) {
        const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
        if (!bucketName) {
          throw new Error("Firebase Storage bucket name is not configured in environment variables.");
        }
        const bucket = storageAdmin.bucket(bucketName);
        const file = bucket.file(`locations/${userId}/${timestamp}.jpg`);

        const base64EncodedImageString = imageDataUrl.replace(/^data:image\/\w+;base64,/, '');
        const imageBuffer = Buffer.from(base64EncodedImageString, 'base64');
        
        const stream = Readable.from(imageBuffer);
        await new Promise((resolve, reject) => {
            const writeStream = file.createWriteStream({
                metadata: {
                    contentType: 'image/jpeg',
                },
            });
            stream.pipe(writeStream)
                  .on('finish', resolve)
                  .on('error', reject);
        });

      // Make the file public and get the URL
      await file.makePublic();
      publicImageUrl = file.publicUrl();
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
