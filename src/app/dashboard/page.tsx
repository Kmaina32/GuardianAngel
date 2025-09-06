
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { saveLocation } from "./actions";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Play,
  Square,
  MapPin,
  Camera,
  Clock,
  ShieldCheck,
  LogOut,
  ShieldAlert,
} from "lucide-react";

type Status = "idle" | "starting" | "tracking" | "error" | "stopping";

interface LastUpdate {
  lat: number;
  lng: number;
  timestamp: number;
  imageBlobUrl: string | null; // Use a blob URL for local preview
}

const UPDATE_INTERVAL = 15000; // 15 seconds

// Helper to convert data URI to Blob
const dataURItoBlob = (dataURI: string) => {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}


export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [status, setStatus] = useState<Status>("idle");
  const [lastUpdate, setLastUpdate] = useState<LastUpdate | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Ensure env variables are loaded client-side
  const telegramBotToken = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID;


  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/");
    }
  }, [user, authLoading, router]);

  const stopStreaming = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const handleStopTracking = useCallback(() => {
    setStatus("stopping");
    stopStreaming();
    setStatus("idle");
    toast({
      title: "Tracking Stopped",
      description: "Data collection has been paused.",
    });
  }, [stopStreaming, toast]);

  const captureAndProcess = useCallback(async () => {
    if (!user) return;
    const timestamp = Date.now();

    // 1. Get Location
    let location: { lat: number; lng: number } | null = null;
    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
          });
        }
      );
      location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    } catch (err) {
      console.error("Error getting location:", err);
       toast({
        variant: "destructive",
        title: "Location Error",
        description: "Could not get location. Please ensure location services are enabled.",
      });
      handleStopTracking();
      return;
    }
    
    // Save location to Firestore via server action
    try {
        const result = await saveLocation({
            lat: location.lat,
            lng: location.lng,
            timestamp,
            userId: user.uid
        });
        if (!result.success) {
            throw new Error(result.error || "Failed to save location.");
        }
    } catch (err: any) {
        // Log error but don't stop tracking for this
        console.error("Failed to save location to Firestore:", err);
        toast({
            variant: "destructive",
            title: "Firestore Error",
            description: "Could not save location data to server.",
        });
    }


    // 2. Capture Image and send to Telegram
    let imageBlob: Blob | null = null;
    let imageBlobUrl: string | null = null;

    if (
      videoRef.current &&
      canvasRef.current &&
      streamRef.current &&
      videoRef.current.readyState >= 2
    ) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
        imageBlob = dataURItoBlob(imageDataUrl);
        imageBlobUrl = URL.createObjectURL(imageBlob);
      }
    }

    // 3. Send data directly to Telegram
    if (!telegramBotToken || !telegramChatId) {
        console.error("Telegram credentials not found on client.");
        toast({
            variant: "destructive",
            title: "Configuration Error",
            description: "Telegram credentials are not configured.",
        });
    } else {
        try {
            const locationLink = `https://maps.google.com/?q=${location.lat},${location.lng}`;
            const messageText = `Location update: ${new Date(timestamp).toLocaleString()}\nCoordinates: ${locationLink}`;

            // Send the text message
            await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: telegramChatId, text: messageText }),
            });

            // Send the photo if it exists
            if (imageBlob) {
                const formData = new FormData();
                formData.append("chat_id", telegramChatId);
                formData.append("photo", imageBlob, "photo.jpg");
                await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendPhoto`, {
                    method: "POST",
                    body: formData,
                });
            }
            
            setLastUpdate({ lat: location.lat, lng: location.lng, timestamp, imageBlobUrl });
            toast({
                title: "Update Sent to Telegram",
                description: `Data sent at ${new Date(timestamp).toLocaleTimeString()}`,
            });

        } catch(err: any) {
            console.error("Error sending update to Telegram:", err);
            toast({
                variant: "destructive",
                title: "Telegram Error",
                description: "Failed to send update. Check console for details.",
            });
            setError("Failed to send update to Telegram.");
            setStatus("error");
        }
    }


    // 4. Schedule next capture
    if (status === 'tracking') {
        timeoutRef.current = setTimeout(captureAndProcess, UPDATE_INTERVAL);
    }

  }, [user, toast, status, handleStopTracking, telegramBotToken, telegramChatId]);
  
  const handleStartTracking = async () => {
    if (!telegramBotToken || !telegramChatId) {
        toast({
            variant: "destructive",
            title: "Missing Configuration",
            description: "Telegram Bot Token or Chat ID is not set in your environment.",
        });
        setError("Telegram configuration is missing.");
        setStatus("error");
        return;
    }
    
    setStatus("starting");
    setError(null);
    try {
      // Request permissions
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus("tracking");
      toast({
        title: "Tracking Started",
        description: `Location and camera data will be sent every ${UPDATE_INTERVAL / 1000}s.`,
      });

      // Initial capture, then set interval
      captureAndProcess();
      
    } catch (err: any) {
      console.error("Permission denied or error starting stream:", err);
      let errorMessage = "Could not start tracking. ";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errorMessage += "Camera or location access was denied.";
      } else {
        errorMessage += "Please check your device permissions.";
      }
      setError(errorMessage);
      setStatus("error");
      toast({
        variant: "destructive",
        title: "Permission Error",
        description: errorMessage,
      });
      stopStreaming();
    }
  };

  useEffect(() => {
    return () => {
      stopStreaming();
      if(lastUpdate?.imageBlobUrl) {
          URL.revokeObjectURL(lastUpdate.imageBlobUrl);
      }
    };
  }, [stopStreaming, lastUpdate]);

  const handleLogout = async () => {
    handleStopTracking();
    await auth.signOut();
    router.push("/");
  };


  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const getStatusBadge = () => {
    switch (status) {
      case "tracking":
        return <Badge variant="default" className="bg-green-500 text-white animate-pulse">Tracking Live</Badge>;
      case "starting":
        return <Badge variant="secondary">Starting...</Badge>;
      case "stopping":
        return <Badge variant="secondary">Stopping...</Badge>;
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      case "idle":
      default:
        return <Badge variant="outline">Idle</Badge>;
    }
  };


  return (
    <div className="min-h-screen w-full bg-gray-50">
      <header className="flex items-center justify-between p-4 bg-card border-b">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-headline font-bold">Guardian Angel</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Logout">
          <LogOut className="w-5 h-5" />
        </Button>
      </header>

      <main className="p-4 md:p-6">
        <div className="max-w-2xl mx-auto grid gap-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Tracking Control</span>
                {getStatusBadge()}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleStartTracking}
                disabled={status === "tracking" || status === "starting"}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                size="lg"
              >
                {status === "starting" ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Play className="mr-2 h-5 w-5" />
                )}
                Start Tracking
              </Button>
              <Button
                onClick={handleStopTracking}
                disabled={status !== "tracking"}
                variant="destructive"
                className="flex-1"
                size="lg"
              >
                 {status === "stopping" ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Square className="mr-2 h-5 w-5" />
                )}
                Stop Tracking
              </Button>
            </CardContent>
             {(status === 'error' || error) && (
              <div className="px-6 pb-4">
                <p className="text-sm text-destructive flex items-center gap-2"><ShieldAlert className="w-4 h-4" /> {error}</p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader>
                <CardTitle>Camera Preview</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="bg-black rounded-md w-full aspect-video overflow-hidden flex items-center justify-center">
                    <video ref={videoRef} playsInline autoPlay muted className="w-full h-full object-cover"></video>
                </div>
                 {/* Hidden canvas for capturing frames */}
                <canvas ref={canvasRef} className="hidden"></canvas>
            </CardContent>
          </Card>


          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Last Update</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
                {lastUpdate ? (
                    <>
                        <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-muted-foreground"/>
                            <span>{new Date(lastUpdate.timestamp).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <MapPin className="w-5 h-5 text-muted-foreground"/>
                            <span>Lat: {lastUpdate.lat.toFixed(4)}, Lng: {lastUpdate.lng.toFixed(4)}</span>
                            <a href={`https://www.google.com/maps?q=${lastUpdate.lat},${lastUpdate.lng}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-xs">View on Map</a>
                        </div>
                        <div className="flex items-start gap-3">
                            <Camera className="w-5 h-5 text-muted-foreground mt-1"/>
                            {lastUpdate.imageBlobUrl ? (
                                <Image 
                                    src={lastUpdate.imageBlobUrl}
                                    alt="Last captured photo"
                                    width={160}
                                    height={120}
                                    data-ai-hint="child safety"
                                    className="rounded-md object-cover border"
                                />
                            ) : (
                                <span>No photo captured.</span>
                            )}
                        </div>
                    </>
                ) : (
                    <p className="text-muted-foreground">No updates yet. Start tracking to see live data.</p>
                )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
