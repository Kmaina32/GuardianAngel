// IMPORTANT: Create a .env.local file in the root of your project
// and add the following environment variables.
// You can get these values from your Firebase project settings.

// Public Keys (safe to expose in the browser)
// Prefix with NEXT_PUBLIC_
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Server-side Keys (NEVER expose in the browser)
// These should be in a .env file that is NOT checked into source control
export const telegramConfig = {
  botToken: process.env.TELEGRAM_BOT_TOKEN,
};
