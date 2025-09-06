
import admin from 'firebase-admin';

// In a managed environment like Firebase App Hosting, the SDK can
// automatically discover the service account credentials.
// For storage, we must provide the bucket name.
if (!admin.apps.length) {
  admin.initializeApp({
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
