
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
      const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (!bucketName) {
        throw new Error("Firebase Storage bucket name is not configured on the server.");
      }
      const bucket = storageAdmin.bucket(bucketName);
      const imageRef = bucket.file(`images/${userId}/${date}/${timestamp}.jpg`);

      await imageRef.save(Buffer.from(imageDataUrl.split(",")[1], 'base64'), {
        metadata: {
          contentType: 'image/jpeg',
        },
      });
      // Note: getDownloadURL is from the client SDK, but we need a URL for the admin SDK reference.
      // A common way is to make the file public and construct the URL, but for security,
      // we'll use the name and assume it can be reconstructed or used if needed.
      // For this app's purpose, we'll construct a gs:// URI which is what the admin SDK often uses.
      // However, for the client, we need an HTTP URL. getDownloadURL is tricky with admin SDK.
      // A simple solution is to make files public for simplicity, but that's not secure.
      // Let's get a signed URL instead, which is secure.
      const [signedUrl] = await imageRef.getSignedUrl({
        action: 'read',
        expires: '2030-01-01', // Set a long expiration for simplicity
      });
      imageUrl = signedUrl;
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
    return {
      success: false,
      error: error.message || "An unknown error occurred on the server.",
    };
  }
}
