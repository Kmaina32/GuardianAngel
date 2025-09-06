
import admin from 'firebase-admin';

// In a managed environment like Firebase App Hosting, the SDK can
// automatically discover the service account credentials.
// This is the recommended "default" way.
if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
