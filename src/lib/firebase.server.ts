import admin from "firebase-admin";

// This check is crucial for server-side initialization.
// The service account key is a JSON file that you download from your Firebase project settings.
// It should be stored securely as a base64 encoded environment variable.
if (!process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY_BASE64 environment variable is not set. Please add it to your .env file.");
}

if (!admin.apps.length) {
  try {
    const serviceAccountJson = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64, 'base64').toString('utf-8');
    const serviceAccount = JSON.parse(serviceAccountJson);

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
  } catch (e: any) {
    console.error("Firebase admin initialization error:", e.message);
    // Throw a more specific error to help with debugging.
    if (e instanceof SyntaxError) {
        throw new Error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY_BASE64. Make sure it is a valid, non-empty Base64 string.");
    }
    // This can happen in development environments with hot-reloading.
    if (!/already exists/u.test(e.message)) {
      throw e;
    }
  }
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();