
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Download, LifeBuoy, ShieldCheck, Bot, Fingerprint, KeyRound } from 'lucide-react';
import Link from 'next/link';

export default function ProjectHelpPage() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 print:bg-white">
      <header className="flex items-center justify-between p-4 bg-card border-b print:hidden">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-headline font-bold">Guardian Angel</h1>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
                <Link href="/">Back to Login</Link>
            </Button>
            <Button onClick={handlePrint} >
                <Download className="mr-2" />
                Download as PDF
            </Button>
        </div>
      </header>

      <main className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-lg">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <LifeBuoy className="w-8 h-8 text-primary" />
                  <CardTitle className="text-3xl">Project Setup Guide</CardTitle>
                </div>
                <p className="text-muted-foreground">
                  Follow these steps to connect the app to Telegram.
                </p>
              </div>
            </CardHeader>
            <CardContent className="prose prose-blue max-w-none dark:prose-invert">
                <Separator className="my-6"/>

                <h2 className="flex items-center gap-3"><Bot className="text-accent" />1. Create a Telegram Bot</h2>
                <p>To send updates, the application needs a Telegram bot. You can create one easily using <strong>BotFather</strong>, which is the official bot for managing all other bots on Telegram.</p>
                <ol>
                    <li><strong>Find BotFather</strong>: Open your Telegram app and search for <code>@BotFather</code>. It's a verified account with a blue checkmark.</li>
                    <li><strong>Start a Conversation</strong>: Start a chat with BotFather and type <code>/start</code>.</li>
                    <li><strong>Create a New Bot</strong>: Send the <code>/newbot</code> command.</li>
                    <li><strong>Name Your Bot</strong>: BotFather will ask you for a name for your bot. This is the display name users will see. You can choose something like "Guardian Angel Monitor".</li>
                    <li><strong>Choose a Username</strong>: Next, you need to give the bot a unique username. It must end in "bot". For example: <code>GuardianAngelTestBot</code>.</li>
                    <li>
                        <div className="flex items-start gap-3">
                            <KeyRound className="w-10 h-10 text-accent mt-1"/>
                            <div>
                                <strong>Get the API Token</strong>: If the username is available, BotFather will provide you with an <strong>API Token</strong>. This token is your bot's password. It will look something like this: <code>8372002504:AAH2Udw9UUbCYjmnn6wXm0XRWAcOnBiJPHs</code>.
                                <br/>
                                <strong className="text-destructive">Copy this token immediately and keep it safe.</strong> You will need it in a moment.
                            </div>
                        </div>
                    </li>
                </ol>

                <Separator className="my-6"/>

                <h2 className="flex items-center gap-3"><Fingerprint className="text-accent" />2. Find Your Telegram Chat ID</h2>
                <p>The application needs to know <em>where</em> to send the messages. This is your personal Telegram Chat ID.</p>
                <ol>
                    <li><strong>Start a Chat with Your New Bot</strong>: Find the bot you just created by searching for its username (e.g., <code>@GuardianAngelTestBot</code>) and send it a message. Anything will do, like "Hello".</li>
                    <li><strong>Use the <code>getUpdates</code> API</strong>: Open your web browser and go to the following URL, replacing <code>&lt;YourBotToken&gt;</code> with the API token you saved earlier:
                        <br/>
                        <code className="break-all">https://api.telegram.org/bot&lt;YourBotToken&gt;/getUpdates</code>
                    </li>
                     <li>
                        <strong>Find the Chat ID in the JSON Response</strong>: You will see a JSON response. Look for <code>result[0].message.chat.id</code>. The number value is your Chat ID.
                        <pre><code>{`{
  "ok": true,
  "result": [
    {
      "update_id": 123456789,
      "message": {
        "chat": {
          "id": 987654321, // <--- THIS IS YOUR CHAT ID
          "type": "private"
        },
        "text": "Hello"
      }
    }
  ]
}`}</code></pre>
                    </li>
                    <li><strong>Save Your Chat ID</strong>: Copy this ID number.</li>
                </ol>

                <Separator className="my-6"/>

                <h2 className="flex items-center gap-3">3. Configure the Application</h2>
                <p>The final step is to add your new credentials to the application's environment configuration.</p>
                <ol>
                    <li><strong>Find the <code>.env.local</code> File</strong>: In the root of the project, you will find a file named <code>.env.local</code>. If it doesn't exist, create it.</li>
                    <li><strong>Add Your Credentials</strong>: Open this file and add the following lines, pasting in the values you just copied:
                    <pre><code>{`# Telegram Credentials
NEXT_PUBLIC_TELEGRAM_BOT_TOKEN=YOUR_BOT_TOKEN_HERE
NEXT_PUBLIC_TELEGRAM_CHAT_ID=YOUR_CHAT_ID_HERE
`}</code></pre>
                    </li>
                    <li>
                        <strong>Add Firebase Keys</strong>: While you are in this file, make sure your Firebase public keys are also present. You can get these from your Firebase project settings.
                        <pre><code>{`# Firebase Public Keys
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=1:...:web:...
`}</code></pre>
                    </li>
                    <li><strong>Restart the Application</strong>: If the application is already running, you must stop it and restart it for the new environment variables to be loaded.</li>
                </ol>
                <Separator className="my-6"/>
                <p className="text-center text-lg font-bold text-green-600">You are now fully configured!</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

    