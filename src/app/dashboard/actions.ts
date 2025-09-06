
"use server";

// NOTE: This server action is temporarily bypassed for testing.
// The client is sending data directly to Telegram, which is INSECURE.
// This must be reverted and fixed to use a secure server-side implementation.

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
  console.log("notifyTelegram server action is currently bypassed for testing.");
  // This function is not being used while testing direct client-to-Telegram communication.
  // Returning a success message to prevent the client from thinking there's an error.
  return { 
    success: true,
    data: { 
        lat: data.lat, 
        lng: data.lng, 
        timestamp: data.timestamp, 
        imageUrl: null 
    }
  };
}
