# Project Help: Setting Up Your Guardian Angel App

This guide will walk you through the necessary steps to configure the Guardian Angel application, specifically how to create a Telegram bot and connect it to the app.

## 1. Creating a Telegram Bot

To send updates, the application needs a Telegram bot. You can create one easily using **BotFather**, which is the official bot for managing all other bots on Telegram.

### Steps to Create the Bot:

1.  **Find BotFather**: Open your Telegram app and search for `@BotFather`. It's a verified account with a blue checkmark.
2.  **Start a Conversation**: Start a chat with BotFather and type `/start`.
3.  **Create a New Bot**: Send the `/newbot` command.
4.  **Name Your Bot**: BotFather will ask you for a name for your bot. This is the display name users will see. You can choose something like "Guardian Angel Monitor".
5.  **Choose a Username**: Next, you need to give the bot a unique username. It must end in "bot". For example: `GuardianAngelTestBot`.
6.  **Get the API Token**: If the username is available, BotFather will congratulate you and provide you with an **API Token**. This token is your bot's password. It will look something like this: `8372002504:AAH2Udw9UUbCYjmnn6wXm0XRWAcOnBiJPHs`.
7.  **Save Your Token**: Copy this token immediately and keep it safe. You will need it in a moment.

## 2. Finding Your Telegram Chat ID

The application needs to know *where* to send the messages. This is your personal Telegram Chat ID.

### Steps to Find Your Chat ID:

1.  **Start a Chat with Your New Bot**: Find the bot you just created by searching for its username (e.g., `@GuardianAngelTestBot`) and send it a message. Anything will do, like "Hello".
2.  **Use the `getUpdates` API**: Open your web browser and go to the following URL, replacing `<YourBotToken>` with the API token you saved earlier:
    ```
    https://api.telegram.org/bot<YourBotToken>/getUpdates
    ```
    For example: `https://api.telegram.org/bot8372002504:AAH2Udw9UUbCYjmnn6wXm0XRWAcOnBiJPHs/getUpdates`
3.  **Find the Chat ID in the JSON Response**: You will see a JSON response in your browser. Look for `result[0].message.chat.id`. The number value is your Chat ID. It will look something like this:
    ```json
    {
      "ok": true,
      "result": [
        {
          "update_id": 123456789,
          "message": {
            "message_id": 1,
            "from": {
              "id": 987654321,
              "is_bot": false,
              "first_name": "YourName",
              "username": "your_username"
            },
            "chat": {
              "id": 987654321, // <--- THIS IS YOUR CHAT ID
              "first_name": "YourName",
              "username": "your_username",
              "type": "private"
            },
            "date": 1678886400,
            "text": "Hello"
          }
        }
      ]
    }
    ```
4.  **Save Your Chat ID**: Copy this ID number and keep it safe.

## 3. Configuring the Application

The final step is to add your new credentials to the application's environment configuration.

1.  **Find the `.env.local` File**: In the root of the project, you will find a file named `.env.local`.
2.  **Add Your Credentials**: Open this file and add or update the following lines, pasting in the values you just copied:
    ```env
    # Telegram Credentials
    NEXT_PUBLIC_TELEGRAM_BOT_TOKEN=8372002504:AAH2Udw9UUbCYjmnn6wXm0XRWAcOnBiJPHs
    NEXT_PUBLIC_TELEGRAM_CHAT_ID=987654321
    ```
3.  **Add Firebase Keys**: While you are in this file, make sure your Firebase public keys are also present. You can get these from your Firebase project settings.
    ```env
    # Firebase Public Keys
    NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
    # ... and so on for all required Firebase keys.
    ```
4.  **Restart the Application**: If the application is already running, you must stop it and restart it for the new environment variables to be loaded.

You are now fully configured! The Guardian Angel app will be able to send location and image updates directly to your private Telegram chat.
