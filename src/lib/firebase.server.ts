
import admin from 'firebase-admin';

// In a managed environment like Firebase App Hosting, the SDK can
// automatically discover the service account credentials.
// For storage, we must provide the bucket name during initialization if not using the default.
// By calling admin.initializeApp() without arguments, it uses the default credentials
// and the default bucket associated with the project.
if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
