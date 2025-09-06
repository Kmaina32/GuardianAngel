
"use server";

import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase.server";

interface LocationData {
  lat: number;
  lng: number;
  timestamp: number;
  userId: string;
}

// This action now only saves location data to Firestore.
// Image uploads are handled directly by the client.
export async function saveLocation(data: LocationData): Promise<{success: boolean, error?: string}> {
  const { lat, lng, timestamp, userId } = data;

  try {
    // Save location data to Firestore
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
      imageUrl: null, // Image is no longer saved to storage, so this is null
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error in saveLocation server action:", error);
    return {
      success: false,
      error: error.message || "An unknown error occurred on the server.",
    };
  }
}
