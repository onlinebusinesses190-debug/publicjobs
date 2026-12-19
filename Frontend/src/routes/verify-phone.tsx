import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Phone, AlertCircle, RotateCcw, X } from "lucide-react";

const API_URL = import.meta.env["VITE_API_URL"] || "https://publicjobs-jk52.onrender.com";

function normalizePhoneNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
  return null;
}

type Step = "phone" | "polling" | "error";

type SubscriptionStatusResponse = {
  success: boolean;
  status: string;
  failureMessage?: string | null;
  message?: string;
  attemptId?: string | null;
  merchantRequestId?: string | null;
  checkoutRequestId?: string | null;
};

async function getSubscriptionStatus(
  attemptId: string | null,
): Promise<SubscriptionStatusResponse> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Session expired. Please sign in again.");

  const statusUrl = new URL(`${API_URL}/api/subscribe/status`);
  if (attemptId) statusUrl.searchParams.set("attemptId", attemptId);
  const response = await fetch(statusUrl, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not check payment status.");
  return data as SubscriptionStatusResponse;
}

export const Route = createFileRoute("/verify-phone")({
  component: VerifyPhonePage,
});

function VerifyPhonePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isConfirmedFailure, setIsConfirmedFailure] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeAttemptIdRef = useRef<string | null>(null);
  const initialCheckStartedRef = useRef(false);
  const pollInFlightRef = useRef(false);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    pollInFlightRef.current = false;
  }, []);

  const startPolling = useCallback(
    (pollingAttemptId: string | null) => {
      stopPolling();
      pollIntervalRef.current = setInterval(async () => {
        if (pollInFlightRef.current) return;
        pollInFlightRef.current = true;
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session) {
            stopPolling();
            setErrorMessage("Session expired. Please sign in again.");
            setStep("error");
            return;
          }

          const subscription = await getSubscriptionStatus(pollingAttemptId);
          const currentAttemptId = activeAttemptIdRef.current;
          if (
            currentAttemptId &&
            subscription.attemptId &&
            currentAttemptId !== subscription.attemptId
          ) {
            return;
          }

          if (subscription.status === "active") {
            stopPolling();
            toast.success("M-PESA standing order confirmed. Redirecting to your dashboard.");
            navigate({ to: "/dashboard", replace: true });
          } else if (subscription.status === "failed" || subscription.status === "cancelled") {
            stopPolling();
            setIsConfirmedFailure(true);
            setErrorMessage(
              subscription.failureMessage ||
                "Safaricom could not complete this standing order. You can try again.",
            );
            setStep("error");
          }
        } catch (error) {
          if (
            error instanceof Error &&
            error.message === "Session expired. Please sign in again."
          ) {
            stopPolling();
            setErrorMessage(error.message);
            setStep("error");
          }
        } finally {
          pollInFlightRef.current = false;
        }
      }, 3000);
    },
    [navigate, stopPolling],
  );

  useEffect(() => {
    const check = async () => {
      if (initialCheckStartedRef.current) return;
      initialCheckStartedRef.current = true;

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate({ to: "/auth", replace: true });
        return;
      }
      setUserId(user.id);

      let currentSubscription: SubscriptionStatusResponse;
      try {
        currentSubscription = await getSubscriptionStatus(null);
      } catch {
        setErrorMessage("Could not check your verification status. Please refresh and try again.");
        setStep("error");
        return;
      }

      if (currentSubscription.status === "active") {
        navigate({ to: "/dashboard", replace: true });
        return;
      }

      if (
        currentSubscription.status === "failed" ||
        currentSubscription.status === "cancelled"
      ) {
        setIsConfirmedFailure(true);
        setErrorMessage(
          currentSubscription.failureMessage ||
            "Safaricom could not complete this standing order. You can try again.",
        );
        setStep("error");
        return;
      }

      if (currentSubscription.status === "pending") {
        activeAttemptIdRef.current = currentSubscription.attemptId ?? null;
        setStep("polling");
        startPolling(currentSubscription.attemptId ?? null);
        return;
      }

      // Email-confirmed users may land here without the immediate post-signup API call.
      // Automatically initiate Ratiba from their profile phone so they do not need a second action.
      const { data: profile } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
        .maybeSingle();

      const profilePhone = normalizePhoneNumber(profile?.phone || "");
      if (!profilePhone) {
        setStep("phone");
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth", replace: true });
        return;
      }

      setPhoneNumber(profilePhone);
      try {
        const res = await fetch(`${API_URL}/api/subscribe`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ phone: profilePhone }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.status === 409 || data.attemptId) {
          activeAttemptIdRef.current = data.attemptId ?? null;
          setStep("polling");
          startPolling(data.attemptId ?? null);
          setIsLoading(false);
          return;
        }

        if (!res.ok) {
          setErrorMessage(data.message || "Could not initiate M-PESA verification");
          toast.error(data.message || "Could not initiate M-PESA verification");
          setStep("phone");
          return;
        }

        activeAttemptIdRef.current = data.attemptId ?? null;
        setStep("polling");
        startPolling(data.attemptId ?? null);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Could not initiate M-PESA verification";
        setErrorMessage(message);
        toast.error(message);
        setStep("phone");
      }
    };
    check();
  }, [navigate, startPolling]);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setErrorMessage("Session expired. Please sign in again.");
      return;
    }
    const normalized = normalizePhoneNumber(phoneNumber);
    if (!normalized) {
      setErrorMessage("Invalid Kenyan phone number");
      return;
    }

    setIsLoading(true);
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    activeAttemptIdRef.current = null;
    setIsConfirmedFailure(false);
    setErrorMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setErrorMessage("No session token");
        setIsLoading(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: normalized }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 409 || data.attemptId) {
        activeAttemptIdRef.current = data.attemptId ?? null;
        setStep("polling");
        startPolling(data.attemptId ?? null);
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        const message = data.message || "Could not initiate M-PESA verification";
        setErrorMessage(message);
        toast.error(message);
        setStep("phone");
        setIsLoading(false);
        return;
      }

      activeAttemptIdRef.current = data.attemptId ?? null;
      setStep("polling");
      startPolling(data.attemptId ?? null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not initiate verification";
      setErrorMessage(message);
      toast.error(message);
      setStep("phone");
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    stopPolling();
    activeAttemptIdRef.current = null;
    setIsConfirmedFailure(false);
    setStep("phone");
    setErrorMessage("");
    setPhoneNumber("");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md">
        {step === "phone" && (
          <>
            <Phone className="mx-auto size-12 text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Verify your Phone Number</h2>
            <p className="mt-2 text-muted-foreground">
              Please help us verify your original phone number where we'll be sending jobs and
              recruitment updates, calls, and Ratiba agreements. 20sh will be auto refunded in case
              deducted. Visit your E citizen portal for more info.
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
                Safaricom may ask you to enter your M-PESA PIN to confirm verification.
              </p>
              <Button
                type="submit"
                variant="hero"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin" /> Sending prompt to your phone...
                  </>
                ) : (
                  "Verify"
                )}
              </Button>
            </form>
          </>
        )}
        {step === "polling" && (
          <>
            <RotateCcw className="mx-auto size-12 animate-spin text-primary-foreground" />
            <p className="mt-4 text-lg font-semibold">
              Check your phone and enter your M-PESA PIN to complete verification.
            </p>
            <Button variant="outline" className="mt-6 w-full" onClick={handleCancel}>
              <X className="mr-2 size-4" /> Cancel
            </Button>
          </>
        )}
        {step === "error" && (
          <>
            <AlertCircle className="mx-auto size-12 text-destructive" />
            <h2 className="mt-4 text-2xl font-bold">
              {isConfirmedFailure ? "Verification failed" : "Could not verify status"}
            </h2>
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
