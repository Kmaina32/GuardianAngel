// IMPORTANT: Create a .env.local file in the root of your project
// and add the following environment variables.
// You can get these values from your Firebase project settings.

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// These are for the Telegram bot notifications.
// You need to create a bot on Telegram and get the token.
// The chat ID is the ID of the chat where you want to receive notifications.
export const telegramConfig = {
  botToken: process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN,
  chatId: process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID,
};
