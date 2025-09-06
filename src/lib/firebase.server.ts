import admin from "firebase-admin";

// This check is crucial for server-side initialization.
// The service account key is a JSON file that you download from your Firebase project settings.
// It should be stored securely as a base64 encoded environment variable.
if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY_BASE64 environment variable is not set. Please add it to your .env file.");
}

const serviceAccountJson = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64, 'base64').toString('utf-8');
const serviceAccount = JSON.parse(serviceAccountJson);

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
