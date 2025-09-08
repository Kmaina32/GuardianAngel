
"use server";

import { auth } from "@/lib/firebase";
import { db, storageAdmin } from "@/lib/firebase.server";
import { FieldValue } from "firebase-admin/firestore";

interface SaveLocationDataInput {
  lat: number;
  lng: number;
  timestamp: number;
  imageDataUri: string | null;
}

// Helper to get parent ID from the logged-in user's email
async function getParentId(userEmail: string): Promise<string | null> {
  // This is a simplified lookup. In a real app, you'd have a more robust way
  // to associate child devices with parent accounts.
  // For this app, we assume the logged-in user *is* the one being tracked,
  // and we find a parent who has this email registered.
  // This part of the logic might need to be adjusted based on the final
  // user structure of the application. For now, we find a parent with a matching email.
  const querySnapshot = await db.collection("parents").where("email", "==", userEmail).limit(1).get();
  if (!querySnapshot.empty) {
    return querySnapshot.docs[0].id;
  }
  return null;
}


export async function saveLocationData(data: SaveLocationDataInput): Promise<{ success: boolean; error?: string }> {
  const user = auth.currentUser;

  // This check is primarily for type-safety and should ideally not be hit
  // if the page is protected by authentication.
  if (!user || !user.email) {
    console.error("Error: User is not authenticated or has no email.");
    return { success: false, error: "User not authenticated." };
  }

  // Find the parent document associated with this user
  const parentId = await getParentId(user.email);
  if (!parentId) {
    // In a multi-user scenario, you might want to create a parent record
    // or handle this case differently. For this app, we'll treat it as an error.
    console.error("Error: No parent account found for this user's email:", user.email);
    return { success: false, error: "No parent account is associated with this device." };
  }

  let imageUrl: string | null = null;
  
  if (data.imageDataUri) {
    try {
      const bucket = storageAdmin.bucket();
      const fileBuffer = Buffer.from(data.imageDataUri.split(",")[1], "base64");
      const fileName = `locations/${parentId}/${data.timestamp}.jpg`;
      const file = bucket.file(fileName);

      await file.save(fileBuffer, {
        metadata: { contentType: "image/jpeg" },
      });
      
      // Make the file public to get a URL.
      // In a production app, you would use signed URLs for security.
      await file.makePublic();
      imageUrl = file.publicUrl();

    } catch (e: any) {
      console.error("Error uploading image to storage:", e);
      return { success: false, error: "Failed to upload image." };
    }
  }

  try {
    const locationDoc = {
      lat: data.lat,
      lng: data.lng,
      timestamp: data.timestamp,
      imageUrl: imageUrl,
    };
    
    // Save the location data in a subcollection of the parent document
    await db.collection("parents").doc(parentId).collection("locations").add(locationDoc);
    
    return { success: true };
  } catch (e: any) {
    console.error("Error saving location to Firestore:", e);
    return { success: false, error: "Failed to save location data." };
  }
}
