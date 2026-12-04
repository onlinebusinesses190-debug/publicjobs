import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Phone, CheckCircle2, AlertCircle, RotateCcw, X } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "https://publicjobs-jk52.onrender.com";

type Step = "phone" | "polling" | "success" | "error";

export const Route = createFileRoute("/verify-phone")({
  component: VerifyPhonePage,
});

function VerifyPhonePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPolling, setIsPolling] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate({ to: "/auth", replace: true });
        return;
      }
      setUserId(user.id);

      const { data: subs } = await supabase
        .from("subscriptions")
        .select("status, phone_number")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (subs?.status === "active") {
        navigate({ to: "/dashboard", replace: true });
        return;
      }

      if (subs?.status === "pending") {
        setStep("polling");
        setIsPolling(true);
        startPolling();
        return;
      }

      // Email-confirmed users may land here without the immediate post-signup API call.
      // Automatically initiate Ratiba from their profile phone so they do not need a second action.
      const { data: profile } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
        .maybeSingle();

      const profilePhone = normalizePhone(profile?.phone || "");
      if (!profilePhone) {
        setStep("phone");
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth", replace: true });
        return;
      }

      setPhoneNumber(profilePhone);
      try {
        const res = await fetch(`${API_URL}/api/subscribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ phone: profilePhone, userId: user.id }),
        });

        const data = await res.json();

        if (res.status === 409) {
          setStep("polling");
          setIsPolling(true);
          startPolling();
          setIsLoading(false);
          return;
        }

        if (!res.ok) {
          setErrorMessage(data.message || "Could not initiate M-PESA verification");
          setStep("error");
        }
      } catch (error: any) {
        setErrorMessage(error.message || "Could not initiate M-PESA verification");
        setStep("error");
      }
    };
    check();
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  const normalizePhone = (p: string) => {
    const digits = p.replace(/\D/g, "");
    if (digits.startsWith("254") && digits.length === 12) return digits;
    if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
    if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
    return null;
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setErrorMessage("Session expired. Please sign in again.");
      return;
    }
    const normalized = normalizePhone(phoneNumber);
    if (!normalized) {
      setErrorMessage("Invalid Kenyan phone number");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setErrorMessage("No session token");
        setIsLoading(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: normalized, userId }),
      });

      const data = await res.json();

      if (res.status === 409) {
        setStep("polling");
        setIsPolling(true);
        startPolling();
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        setErrorMessage(data.message || "Subscription failed");
        setIsLoading(false);
        return;
      }

      setStep("polling");
      setIsPolling(true);
      startPolling();
    } catch (err: any) {
      setErrorMessage(err.message || "Subscription failed");
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const startPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }

    pollIntervalRef.current = setInterval(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) {
          stopPolling();
          setErrorMessage("Session expired. Please sign in again.");
          return;
        }

        const res = await fetch(`${API_URL}/api/subscribe/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setErrorMessage(data.message || "Could not check status");
          stopPolling();
          return;
        }

        const data = await res.json();

        if (data.status === "active") {
          stopPolling();
          setStep("success");
        } else if (data.status === "failed") {
          stopPolling();
          setErrorMessage("Verification failed. Please try again.");
          setStep("error");
        }
        // If still pending, keep polling
      } catch (err: any) {
        // Continue polling on network errors
      }
    }, 3000);
  };

  const stopPolling = () => {
    setIsPolling(false);
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const handleCancel = () => {
    stopPolling();
    setStep("phone");
    setErrorMessage("");
    setPhoneNumber("");
  };

  if (step === "success") {
    window.location.href = "/dashboard";
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md">
        {step === "phone" && (
          <>
            <Phone className="mx-auto size-12 text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Activate your subscription</h2>
            <p className="mt-2 text-muted-foreground">
              You must activate your subscription to access the dashboard. You will be deducted KES 20 weekly.
            </p>
            <form onSubmit={handleVerify} className="mt-6 space-y-4">
              <Label>Safaricom M-PESA phone number</Label>
              <Input
                type="tel"
                inputMode="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\s/g, ""))}
                placeholder="0712 345 678"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                KES 20 will be deducted weekly to keep your subscription active.
              </p>
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" /> : null} Activate
              </Button>
            </form>
          </>
        )}
        {step === "polling" && (
          <>
            <RotateCcw className="mx-auto size-12 animate-spin text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Waiting for M-PESA PIN</h2>
            <p className="mt-2 text-muted-foreground">
              Check your phone. Enter your M-PESA PIN to authorize access.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              KES 20 will be automatically refunded once verification completes.
            </p>
            <Button variant="outline" className="mt-6 w-full" onClick={handleCancel}>
              <X className="mr-2 size-4" /> Cancel
            </Button>
          </>
        )}
        {step === "success" && (
          <>
            <CheckCircle2 className="mx-auto size-12 text-success-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Verification successful</h2>
            <p className="mt-2 text-muted-foreground">
              Redirecting to dashboard...
            </p>
          </>
        )}
        {step === "error" && (
          <>
            <AlertCircle className="mx-auto size-12 text-destructive" />
            <h2 className="mt-4 text-2xl font-bold">Verification failed</h2>
            <p className="mt-2 text-muted-foreground">{errorMessage}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              You must verify your phone number before accessing the dashboard.
            </p>
            <Button onClick={handleCancel} variant="hero" className="mt-6 w-full">
              Try again
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
