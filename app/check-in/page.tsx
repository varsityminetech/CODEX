"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const QrReader = dynamic(() => import("react-qr-reader").then((mod) => mod.QrReader), {
  ssr: false,
});

type ScanStatus = "idle" | "scanning" | "valid" | "already_used" | "invalid" | "error";

type ScanResponse = {
  status: "valid" | "already_used" | "invalid";
  ticket?: {
    id?: string | null;
    event_title?: string | null;
    attendee_name?: string | null;
    checked_in_at?: string | null;
  };
  error?: string;
};

const statusCopy: Record<ScanStatus, { label: string; tone: "default" | "success" | "warning" | "error" }> = {
  idle: { label: "Ready to scan", tone: "default" },
  scanning: { label: "Scanning...", tone: "warning" },
  valid: { label: "Ticket valid", tone: "success" },
  already_used: { label: "Ticket already used", tone: "error" },
  invalid: { label: "Invalid ticket", tone: "error" },
  error: { label: "Error", tone: "error" },
};

function toneClassName(tone: "default" | "success" | "warning" | "error") {
  switch (tone) {
    case "success":
      return "bg-green-100 text-green-800";
    case "warning":
      return "bg-amber-100 text-amber-800";
    case "error":
      return "bg-red-100 text-red-800";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export default function CheckInPage() {
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [message, setMessage] = useState("Point your camera at a ticket QR code.");
  const [lastTicket, setLastTicket] = useState<ScanResponse["ticket"] | undefined>(undefined);
  const [isOnline, setIsOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const processingRef = useRef(false);
  const lastPayloadRef = useRef<string | null>(null);

  const statusMeta = useMemo(() => statusCopy[status], [status]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setStatus("error");
      setMessage("Offline: check-in is limited until you reconnect.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handlePayload = async (payload: string) => {
    if (!payload || processingRef.current || payload === lastPayloadRef.current) {
      return;
    }

    processingRef.current = true;
    setStatus("scanning");
    setMessage("Validating ticket...");

    try {
      const response = await fetch("/api/check-in/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qr_payload: payload }),
      });

      const data = (await response.json()) as ScanResponse;

      if (!response.ok) {
        setStatus("error");
        setMessage(data.error ?? "Failed to validate ticket");
        return;
      }

      setLastTicket(data.ticket);

      if (data.status === "valid") {
        setStatus("valid");
        setMessage(
          `Ticket validated${data.ticket?.attendee_name ? ` for ${data.ticket.attendee_name}` : ""}.`
        );
      } else if (data.status === "already_used") {
        setStatus("already_used");
        setMessage("This ticket was already checked in.");
      } else {
        setStatus("invalid");
        setMessage("Ticket is invalid or for an inactive event.");
      }
    } catch (error) {
      console.error(error);
      setStatus("error");
      setMessage(
        navigator.onLine
          ? "Unexpected error while scanning."
          : "Offline: unable to validate ticket until connection is restored."
      );
    } finally {
      lastPayloadRef.current = payload;
      processingRef.current = false;
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-3xl font-semibold">Check-in</h1>
        <p className="text-muted-foreground">
          Use the camera to scan ticket QR codes and mark attendees as checked in.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scanner</CardTitle>
          <CardDescription>
            Grant camera permission when prompted. Hold the code steady until it is recognized.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-[2fr_1fr] md:items-start">
          <div className="overflow-hidden rounded-lg border bg-muted/30">
            <QrReader
              constraints={{ facingMode: "environment" }}
              onResult={(result, error) => {
                if (result?.text) {
                  handlePayload(result.text);
                }

                if (error) {
                  console.debug(error);
                }
              }}
              style={{ width: "100%" }}
            />
          </div>

          <div className="flex flex-col gap-3">
            {!isOnline ? (
              <Badge className="w-fit bg-amber-100 text-amber-900">Offline mode</Badge>
            ) : null}
            <Badge className={cn("w-fit", toneClassName(statusMeta.tone))}>
              {statusMeta.label}
            </Badge>
            <p className="text-sm text-muted-foreground">{message}</p>

            {lastTicket?.event_title ? (
              <div className="rounded-md border bg-muted/20 p-3 text-sm">
                <div className="font-medium">{lastTicket.event_title}</div>
                {lastTicket.attendee_name ? (
                  <div className="text-muted-foreground">Attendee: {lastTicket.attendee_name}</div>
                ) : null}
                {lastTicket.checked_in_at ? (
                  <div className="text-muted-foreground">
                    Checked in at: {new Date(lastTicket.checked_in_at).toLocaleString()}
                  </div>
                ) : null}
              </div>
            ) : null}

            <Button
              variant="outline"
              onClick={() => {
                lastPayloadRef.current = null;
                setStatus("idle");
                setMessage("Point your camera at a ticket QR code.");
              }}
            >
              Reset scanner
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
