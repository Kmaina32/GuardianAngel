# Guardian Angel - Real-Time Tracking Application

This is a Next.js application designed to act as a "Guardian Angel," providing real-time location and visual updates from a device to a designated Telegram chat. It's built for parents or guardians to monitor a device's location and surroundings for safety and peace of mind.

## ✨ Key Features

-   **User Authentication**: Secure login and registration system for parents using Firebase Authentication.
-   **Real-Time Tracking**: Captures GPS coordinates from the device at regular intervals.
-   **Camera Capture**: Uses the device's camera to capture a photo with each location update.
-   **Telegram Integration**: Sends the location data (as a map link) and the captured photo directly to a private Telegram chat in real-time.
-   **Simple Control Interface**: A clean dashboard allows the user to easily start and stop the tracking process.
-   **Client-Side Logic**: All tracking and API calls are handled directly on the client, simplifying the architecture and removing the need for a complex server backend for the core functionality.

## 🛠️ Tech Stack

-   **Framework**: [Next.js](https://nextjs.org/) (React)
-   **Authentication**: [Firebase Authentication](https://firebase.google.com/docs/auth)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/) with [ShadCN UI](https://ui.shadcn.com/) components
-   **Real-time Communication**: [Telegram Bot API](https://core.telegram.org/bots/api)

## 🚀 Getting Started

### 1. Prerequisites

-   [Node.js](https://nodejs.org/) (v18 or later)
-   [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
-   A [Firebase](https://firebase.google.com/) project
-   A [Telegram Bot](https://core.telegram.org/bots#creating-a-new-bot) and its API Token
-   Your Telegram Chat ID

### 2. Installation

Clone the repository and install the dependencies:

```bash
git clone <repository-url>
cd <repository-name>
npm install
```

### 3. Environment Configuration

This project requires environment variables to connect to Firebase and Telegram. Create a `.env.local` file in the root of your project and add the following keys.

You can get your Firebase configuration from your Firebase project settings (`Project Settings > General > Your apps > Web app`).

```env
# Firebase Public Keys
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=1:...:web:...

# Telegram Credentials
NEXT_PUBLIC_TELEGRAM_BOT_TOKEN=...your_bot_token...
NEXT_PUBLIC_TELEGRAM_CHAT_ID=...your_chat_id...
```

**How to get your Telegram Chat ID:**
1.  After creating your bot with BotFather, send a message to your bot from your Telegram account.
2.  Then, open your browser and visit the following URL, replacing `<YourBotToken>` with your actual token:
    `https://api.telegram.org/bot<YourBotToken>/getUpdates`
3.  Look for the JSON response. You will find the chat ID under `message.chat.id`.

### 4. Running the Development Server

Once the dependencies are installed and the environment variables are set, you can run the application:

```bash
npm run dev
```

The application will be available at `http://localhost:9002`.

## How It Works

1.  A user (parent) registers for an account.
2.  The user logs in and accesses the Dashboard.
3.  On the device to be tracked, the user logs in and clicks "Start Tracking".
4.  The application requests permission for camera and location access.
5.  Every 5 seconds, the app captures the device's GPS coordinates and a photo from the camera.
6.  It then sends this data directly to the specified Telegram chat via the Telegram Bot API.
7.  The tracking continues until the user presses "Stop Tracking".
