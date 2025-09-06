
import admin from 'firebase-admin';

// This check is crucial for server-side initialization.
if (!admin.apps.length) {
  const base64Key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64;

  if (!base64Key) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT_KEY_BASE64 environment variable is not set.'
    );
  }

  try {
    // Decode the base64 string to a UTF-8 string
    const serviceAccountJson = Buffer.from(base64Key, 'base64').toString(
      'utf-8'
    );
    
    // Parse the string as JSON
    const serviceAccount = JSON.parse(serviceAccountJson);

    // Initialize the app with the service account credentials
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
  } catch (error: any) {
    console.error('Firebase admin initialization error:', error.message);
    // Provide a more specific and helpful error message
    if (error.code === 'ERR_INVALID_ARG_TYPE') {
       throw new Error(
        'Failed to decode FIREBASE_SERVICE_ACCOUNT_KEY_BASE64. Make sure it is a valid, non-empty Base64 string without any extra characters or line breaks.'
      );
    }
    if (error instanceof SyntaxError) {
      throw new Error(
        'Failed to parse the decoded service account JSON. The Base64 key may be corrupted.'
      );
    }
    throw error;
  }
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();
