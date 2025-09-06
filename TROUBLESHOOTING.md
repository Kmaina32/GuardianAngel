# Troubleshooting Guide

This document provides a summary of the errors encountered during the development of this application and the steps taken to resolve them.

## 1. Client-Side Errors

### 1.1. `FormDescription is not defined` in `register/page.tsx`

-   **Symptom:** A runtime error occurred because the `FormDescription` component was used in the registration form without being imported from `@/components/ui/form`.
-   **Resolution:** The missing component was added to the import statement in `src/app/register/page.tsx`.

### 1.2. CORS Policy Error on Firebase Storage Uploads

-   **Symptom:** The browser blocked requests to upload images directly to Firebase Storage from the client-side code, resulting in a CORS (Cross-Origin Resource Sharing) error. This is a standard security measure to prevent cross-site request forgery.
-   **Initial Idea:** Add Firebase Storage security rules (`storage.rules`) to allow uploads. While necessary for security, this doesn't solve the browser's CORS preflight check issue in all development environments.
-   **Resolution:** The architecture was changed to handle image uploads via the Next.js server.
    1.  The client now captures the image as a Base64 data URI.
    2.  This data URI is sent to the `notifyTelegram` server action.
    3.  The server action then handles the upload to Firebase Storage and communication with the Telegram API. This completely bypasses browser CORS restrictions.

### 1.3. `Firebase: Error (auth/invalid-api-key)`

-   **Symptom:** The application failed to initialize on the client-side because the Firebase SDK could not find a valid API key.
-   **Cause:** The public Firebase configuration values (like `apiKey`, `authDomain`, etc.) were missing from the environment variables accessible by the browser. Server-side environment variables (in `.env`) are not exposed to the client.
-   **Resolution:** A `.env.local` file was created to store the `NEXT_PUBLIC_` prefixed Firebase configuration keys. Next.js automatically makes these variables available to the client-side code, allowing the Firebase SDK to initialize correctly.

## 2. Server-Side Errors (Internal Server Error - 500)

### 2.1. `FirebaseError: Failed to get document because the client is offline`

-   **Symptom:** The server action would crash with a 500 error, and the client would receive a generic "client is offline" message from the Firebase SDK.
-   **Cause:** The `notifyTelegram` server action was attempting to use the **client-side** Firebase SDK (`import { db } from "@/lib/firebase"`). This SDK is not designed to run in a Node.js server environment and lacks proper authentication context, causing it to fail.
-   **Resolution:** The action was updated to use the **Firebase Admin SDK** (`import { db } from "@/lib/firebase.server"`), which is specifically designed for secure backend environments.

### 2.2. `Error: The default Firebase app does not exist.`

-   **Symptom:** After switching to the Admin SDK, the server action still crashed because the SDK was not initialized.
-   **Cause:** The Firebase Admin SDK requires explicit initialization with service account credentials. This initialization was missing or failing.
-   **Resolution:** Logic was added to `src/lib/firebase.server.ts` to initialize the Firebase Admin app using a service account key from the environment variables.

### 2.3. `SyntaxError: ... in JSON at position ...`

-   **Symptom:** The server would fail to start, crashing with a `SyntaxError` when trying to parse the `FIREBASE_SERVICE_ACCOUNT_KEY` environment variable. This includes errors like `Bad escaped character in string literal` and `Expected property name or '}' in JSON`.
-   **Cause:** The JSON service account key stored in the `.env` file contained special characters and newlines (`\n`) that were not properly escaped. Storing the raw JSON key as a string in an environment variable is highly error-prone, as shell environments and build tools can misinterpret characters.
-   **Resolution:** The most robust solution was implemented:
    1.  The multi-line JSON key was encoded into a single-line **Base64 string**.
    2.  This Base64 string was stored in the `.env` file under `FIREBASE_SERVICE_ACCOUNT_KEY_BASE64`.
    3.  The `src/lib/firebase.server.ts` file was updated to decode this Base64 string back into a JSON string before parsing it. This completely eliminates any character escaping issues.

### 2.4. `Error: Telegram configuration missing on server.`

-   **Symptom:** The server action failed because it could not find the necessary Telegram Bot Token to send notifications.
-   **Cause:** The `TELEGRAM_BOT_TOKEN` was not correctly set up in the `.env` file.
-   **Resolution:** The user-provided Telegram token was added to the `.env` file, allowing the server action to successfully authenticate with the Telegram API.
