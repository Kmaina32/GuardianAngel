import admin from "firebase-admin";

// This check is crucial for server-side initialization.
// The service account key is a JSON file that you download from your Firebase project settings.
// It should be stored securely as an environment variable.
if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY environment variable is not set. Please add it to your .env file.");
}

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
  } catch (e: any) {
    // This can happen in development environments with hot-reloading.
    if (!/already exists/u.test(e.message)) {
      console.error("Firebase admin initialization error", e.stack);
    }
  }
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
