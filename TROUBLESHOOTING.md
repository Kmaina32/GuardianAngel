# Troubleshooting Guide

This document provides a summary of the errors encountered during the development of this application and the steps taken to resolve them.

## 1. Server-Side Errors (Internal Server Error - 500)

### 1.1. `Error: The default Firebase app does not exist.`

-   **Symptom:** The server action would crash with a 500 error because the Firebase Admin SDK was being used before it was initialized.
-   **Cause:** The initialization logic was either missing or failing, preventing the server-side part of the application from communicating with Firebase services.
-   **Resolution:** The final and correct approach was to simplify the server-side initialization in `src/lib/firebase.server.ts`. By relying on **Application Default Credentials (ADC)** in the managed App Hosting environment, the need for manually handling service account keys was eliminated. The code was reduced to:
    ```typescript
    import admin from 'firebase-admin';

    if (!admin.apps.length) {
      admin.initializeApp();
    }

    export const db = admin.firestore();
    export const authAdmin = admin.auth();
    export const storageAdmin = admin.storage();
    ```

### 1.2. `SyntaxError: ... in JSON at position ...`

-   **Symptom:** The server would fail to start, crashing with various `SyntaxError` messages (`Expected property name or '}'`, `Bad escaped character`, `Bad control character`) when trying to parse the `FIREBASE_SERVICE_ACCOUNT_KEY` environment variable.
-   **Cause:** This was a persistent and difficult issue. Storing the multi-line JSON service account key directly in a `.env` file is highly error-prone. Special characters and newlines (`\n`) were being misinterpreted by the shell or the `dotenv` library, leading to invalid JSON strings. Attempts to manually escape the string or use single quotes were unsuccessful.
-   **Resolution:** The most robust solution, which was eventually abandoned in favor of ADC, was to Base64 encode the service account key. This completely avoids character escaping issues.
    1.  The multi-line JSON key was encoded into a single-line **Base64 string**.
    2.  This Base64 string was stored in the `.env` file under `FIREBASE_SERVICE_ACCOUNT_KEY_BASE64`.
    3.  The `src/lib/firebase.server.ts` file was updated to decode this Base64 string back into a JSON string before parsing it.
    
    Ultimately, switching to **Application Default Credentials (ADC)** as described in section 1.1 made this entire workaround unnecessary.

## 2. Client-Side Errors

### 2.1. `Firebase: Error (auth/invalid-api-key)` / `POST ... 400 Bad Request`

-   **Symptom:** The application fails to initialize on the client-side, with the browser console showing a `400 Bad Request` for Firebase authentication endpoints or a direct `auth/invalid-api-key` error.
-   **Cause:** The public Firebase configuration values (like `apiKey`, `authDomain`, etc.) were missing from the environment variables accessible by the browser. Server-side environment variables (in `.env`) are not exposed to the client. The `firebaseConfig` object in `src/lib/firebase.ts` was receiving `undefined` values.
-   **Resolution:** A `.env.local` file was created to store the `NEXT_PUBLIC_` prefixed Firebase configuration keys. Next.js automatically makes these variables available to the client-side code, allowing the Firebase SDK to initialize correctly. Validation was also added to `src/lib/firebase.ts` to throw a clear error if these keys are missing.

### 2.2. `FormDescription is not defined` in `register/page.tsx`

-   **Symptom:** A runtime error occurred because the `FormDescription` component was used in the registration form without being imported from `@/components/ui/form`.
-   **Resolution:** The missing component was added to the import statement in `src/app/register/page.tsx`.

### 2.3. CORS Policy Error on Firebase Storage Uploads

-   **Symptom:** The browser blocked requests to upload images directly to Firebase Storage from the client-side code, resulting in a CORS (Cross-Origin Resource Sharing) error. This is a standard security measure to prevent cross-site request forgery.
-   **Resolution:** The architecture was changed to handle image uploads via a Next.js Server Action.
    1.  The client now captures the image as a Base64 data URI.
    2.  This data URI is sent to the `notifyTelegram` server action.
    3.  The server action then handles the upload to Firebase Storage and communication with the Telegram API. This completely bypasses browser CORS restrictions.

## 3. Configuration Errors

### 3.1. `Error: Telegram configuration missing on server.`

- **Symptom:** The tracking functionality would start, but no notifications were sent. The browser console showed an error indicating the server was missing its Telegram configuration.
- **Cause:** The server-side action `notifyTelegram` requires both a `TELEGRAM_BOT_TOKEN` and a `TELEGRAM_CHAT_ID` to be present in the server's environment variables (the `.env` file). These were missing.
- **Resolution:**
    1. The `TELEGRAM_BOT_TOKEN` was obtained from Telegram's BotFather and added to the `.env` file.
    2. The `TELEGRAM_CHAT_ID` was obtained by sending a message to the bot and using the `getUpdates` API endpoint. It was then added to the `.env` file.
    3. The `notifyTelegram` action was confirmed to correctly load these variables from `process.env`.
