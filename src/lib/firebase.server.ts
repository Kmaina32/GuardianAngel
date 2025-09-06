
import admin from 'firebase-admin';

// In a managed environment like Firebase App Hosting, the SDK can
// automatically discover the service account credentials.
// For storage, we must provide the bucket name during initialization.
if (!admin.apps.length) {
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!storageBucket) {
    throw new Error("Firebase Storage bucket name is not configured. Set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET in your environment variables.");
  }
  admin.initializeApp({
    storageBucket: storageBucket,
  });
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
