
"use server";

import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase.server";

interface LocationData {
  lat: number;
  lng: number;
  timestamp: number;
  userId: string;
}

// This action saves location data to Firestore.
export async function saveLocation(data: LocationData): Promise<{success: boolean, error?: string}> {
  const { lat, lng, timestamp, userId } = data;

  if (!userId) {
    return { success: false, error: "User not authenticated." };
  }

  try {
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
