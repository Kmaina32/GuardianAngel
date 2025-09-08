
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  History,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

type Status = "idle" | "starting" | "tracking" | "error" | "stopping";

interface LocationUpdate {
  lat: number;
  lng: number;
  timestamp: number;
  imageBlobUrl: string | null;
}

const UPDATE_INTERVAL = 5000; // 5 seconds
const MAX_UPDATES_TO_SHOW = 10;

const dataURItoBlob = (dataURI: string): Blob | null => {
  if (!dataURI) return null;
  const parts = dataURI.split(",");
  if (parts.length < 2) return null;

  try {
    const byteString = atob(parts[1]);
    const mimeString = parts[0].split(":")[1].split(";")[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
  } catch (error) {
    console.error("Error converting data URI to Blob:", error);
    return null;
  }
};


export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [status, setStatus] = useState<Status>("idle");
  const [lastUpdates, setLastUpdates] = useState<LocationUpdate[]>([]);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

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
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopStreaming();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      lastUpdates.forEach(update => {
        if (update.imageBlobUrl) {
          URL.revokeObjectURL(update.imageBlobUrl);
        }
      });
    };
  }, [stopStreaming, lastUpdates]);

  const captureAndSend = useCallback(async () => {
    const timestamp = Date.now();

    let location: { lat: number; lng: number } | null = null;
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });
      location = { lat: position.coords.latitude, lng: position.coords.longitude };
    } catch (err) {
      console.error("Error getting location:", err);
      toast({ variant: "destructive", title: "Location Error", description: "Could not get location. Ensure services are enabled." });
      setStatus("error");
      setError("Failed to get location.");
      return;
    }

    let imageBlob: Blob | null = null;
    if (videoRef.current && canvasRef.current && videoRef.current.readyState >= 2) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
        imageBlob = dataURItoBlob(imageDataUrl);
      }
    }

    if (!telegramBotToken || !telegramChatId) {
      console.error("Telegram credentials not found.");
      toast({ variant: "destructive", title: "Configuration Error", description: "Telegram credentials are not configured." });
      setStatus("error");
      setError("Telegram configuration is missing.");
      return;
    }

    try {
      const locationLink = `https://maps.google.com/?q=${location.lat},${location.lng}`;
      const messageText = `Guardian Angel Update:\nTime: ${new Date(timestamp).toLocaleString()}\nLocation: ${locationLink}`;
      
      const messageResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: telegramChatId, text: messageText }),
      });
      const messageResult = await messageResponse.json();
      if (!messageResult.ok) throw new Error(messageResult.description || "Failed to send message");

      if (imageBlob) {
        const formData = new FormData();
        formData.append("chat_id", telegramChatId);
        formData.append("photo", imageBlob, "photo.jpg");
        const photoResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendPhoto`, { method: "POST", body: formData });
        const photoResult = await photoResponse.json();
        if (!photoResult.ok) throw new Error(photoResult.description || "Failed to send photo");
      }

      const imageBlobUrl = imageBlob ? URL.createObjectURL(imageBlob) : null;
      
      setLastUpdates(prev => {
        const newUpdate: LocationUpdate = {
          lat: location!.lat,
          lng: location!.lng,
          timestamp,
          imageBlobUrl,
        };
        const updatedList = [newUpdate, ...prev];
        // Revoke the URL of the oldest blob if we're over the limit
        if (updatedList.length > MAX_UPDATES_TO_SHOW && updatedList[MAX_UPDATES_TO_SHOW]?.imageBlobUrl) {
          URL.revokeObjectURL(updatedList[MAX_UPDATES_TO_SHOW].imageBlobUrl!);
        }
        return updatedList.slice(0, MAX_UPDATES_TO_SHOW);
      });

      toast({ title: "Update Sent", description: `Data sent at ${new Date(timestamp).toLocaleTimeString()}` });
    } catch (err: any) {
      console.error("Error sending update to Telegram:", err);
      toast({ variant: "destructive", title: "Telegram Error", description: err.message || "Failed to send update. Check console." });
      setStatus("error");
      setError("Failed to send update to Telegram.");
    }
  }, [toast, telegramBotToken, telegramChatId]);

  const handleStartTracking = async () => {
    if (!telegramBotToken || !telegramChatId) {
      toast({ variant: "destructive", title: "Missing Configuration", description: "Telegram Bot Token or Chat ID is not set." });
      setError("Telegram configuration is missing.");
      setStatus("error");
      return;
    }

    setStatus("starting");
    setError(null);
    setLastUpdates([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus("tracking");
      toast({ title: "Tracking Started", description: `Data will be sent every ${UPDATE_INTERVAL / 1000}s.` });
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
      toast({ variant: "destructive", title: "Permission Error", description: errorMessage });
      stopStreaming();
    }
  };

  const handleStopTracking = useCallback(() => {
    setStatus("stopping");
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    stopStreaming();
    setStatus("idle");
    toast({ title: "Tracking Stopped", description: "Data collection has been paused." });
  }, [stopStreaming, toast]);

  useEffect(() => {
    if (status === "tracking") {
      intervalRef.current = setInterval(captureAndSend, UPDATE_INTERVAL);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    // Cleanup on status change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [status, captureAndSend]);

  const handleLogout = async () => {
    if (status === 'tracking') {
      handleStopTracking();
    }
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
                {status === "starting" ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Play className="mr-2 h-5 w-5" />}
                Start Tracking
              </Button>
              <Button
                onClick={handleStopTracking}
                disabled={status !== "tracking"}
                variant="destructive"
                className="flex-1"
                size="lg"
              >
                {status === "stopping" ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Square className="mr-2 h-5 w-5" />}
                Stop Tracking
              </Button>
            </CardContent>
            {(status === "error" && error) && (
              <div className="px-6 pb-4">
                <p className="text-sm text-destructive flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" /> {error}
                </p>
              </div>
            )}
          </Card>
          
          <video ref={videoRef} playsInline autoPlay muted className="w-full rounded-md bg-black hidden"></video>
          <canvas ref={canvasRef} className="hidden"></canvas>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-6 h-6 text-muted-foreground"/>
                <span>Recent Updates</span>
              </CardTitle>
              <CardDescription>Showing the last {MAX_UPDATES_TO_SHOW} updates.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
              {lastUpdates.length > 0 ? (
                <div className="space-y-6">
                  {lastUpdates.map((update, index) => (
                    <div key={update.timestamp}>
                      <div className="grid gap-3">
                        <div className="flex items-center gap-3">
                          <Clock className="w-5 h-5 text-muted-foreground" />
                          <span>{new Date(update.timestamp).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <MapPin className="w-5 h-5 text-muted-foreground" />
                          <span>Lat: {update.lat.toFixed(4)}, Lng: {update.lng.toFixed(4)}</span>
                          <a href={`https://www.google.com/maps?q=${update.lat},${update.lng}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-xs">
                            View on Map
                          </a>
                        </div>
                        <div className="flex items-start gap-3">
                          <Camera className="w-5 h-5 text-muted-foreground mt-1" />
                          {update.imageBlobUrl ? (
                            <Image
                              src={update.imageBlobUrl}
                              alt={`Captured photo at ${new Date(update.timestamp).toLocaleTimeString()}`}
                              width={160}
                              height={120}
                              data-ai-hint="child safety"
                              className="rounded-md object-cover border"
                            />
                          ) : (
                            <span>No photo captured.</span>
                          )}
                        </div>
                      </div>
                      {index < lastUpdates.length - 1 && <Separator className="mt-6"/>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">
                  No updates yet. Start tracking to see live data.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

    