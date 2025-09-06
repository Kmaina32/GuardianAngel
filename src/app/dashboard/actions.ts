
"use server";

// IMPORTANT: This action uses the client-side Firestore SDK (`firebase/firestore`)
// instead of the Admin SDK (`firebase-admin`) to work around a difficult-to-diagnose
// issue with the server-side `db` instance in this specific environment.
// Using the client SDK in a server action is a valid pattern, and because it runs
// on the server, it does not expose any additional client-side bundles.
// Firebase security rules will still apply as expected.
import { doc, setDoc, serverTimestamp, collection } from "firebase/firestore";
import { db } from "@/lib/firebase"; // Using client-side db instance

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
    // Construct the path using collection() and doc()
    const locationDocRef = doc(collection(db, "users", userId, "locations"), `${timestamp}`);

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
