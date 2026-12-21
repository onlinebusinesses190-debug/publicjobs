import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Phone, AlertCircle, RotateCcw, X } from "lucide-react";

const API_URL = import.meta.env['VITE_API_URL'] || "https://publicjobs-jk52.onrender.com";

type Step = "phone" | "polling" | "error";

type SubscriptionStatusResponse = {
  success: boolean;
  status: string;
  failureMessage?: string | null;
  message?: string;
  merchantRequestId?: string | null;
  checkoutRequestId?: string | null;
  orderMatched?: boolean;
};

async function getSubscriptionStatus(orderId?: string | null): Promise<SubscriptionStatusResponse> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Session expired. Please sign in again.");

  // Poll the order-specific status endpoint when we have an orderId.
  const url = orderId
    ? `${API_URL}/api/subscription-status/${encodeURIComponent(orderId)}`
    : `${API_URL}/api/subscribe/status`;

  const response = await fetch(url, {
    cache: "no-store",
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
  const [userId, setUserId] = useState<string | null>(null);
  const [merchantRequestId, setMerchantRequestId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeMerchantRequestIdRef = useRef<string | null>(null);
  const activeOrderIdRef = useRef<string | null>(null);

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

      if (subs?.status === "failed" || subs?.status === "cancelled") {
        setErrorMessage("");
        setStep("phone");
        return;
      }

      if (subs?.status === "pending") {
        setStep("polling");
        startPolling(orderId);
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
          startPolling(activeOrderIdRef.current ?? null);
          setIsLoading(false);
          return;
        }

        if (!res.ok) {
          setErrorMessage(data.message || "Verification failed");
          setStep("error");
          return;
        }

        activeMerchantRequestIdRef.current = data.merchantRequestId ?? null;
        setMerchantRequestId(data.merchantRequestId ?? null);
        activeOrderIdRef.current = data.orderId ?? data.attemptId ?? null;
        setOrderId(data.orderId ?? data.attemptId ?? null);
        setStep("polling");
        startPolling(data.orderId ?? data.attemptId ?? null);
      } catch (err: any) {
        setErrorMessage(err.message || "Could not initiate M-PESA verification");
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
        activeOrderIdRef.current = data.orderId ?? data.attemptId ?? null;
        setOrderId(data.orderId ?? data.attemptId ?? null);
        startPolling(data.orderId ?? data.attemptId ?? null);
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        setErrorMessage(data.message || "Verification failed");
        setIsLoading(false);
        return;
      }

      activeMerchantRequestIdRef.current = data.merchantRequestId ?? null;
      setMerchantRequestId(data.merchantRequestId ?? null);
      activeOrderIdRef.current = data.orderId ?? data.attemptId ?? null;
      setOrderId(data.orderId ?? data.attemptId ?? null);
      setStep("polling");
      startPolling(data.orderId ?? data.attemptId ?? null);
    } catch (err: any) {
      setErrorMessage(err.message || "Verification failed");
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const startPolling = (orderIdParam?: string | null) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }

    const effectiveOrderId = orderIdParam ?? orderId ?? activeOrderIdRef.current ?? null;

    pollIntervalRef.current = setInterval(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          stopPolling();
          setErrorMessage("Session expired. Please sign in again.");
          setStep("error");
          return;
        }

        const subscription = await getSubscriptionStatus(effectiveOrderId);

        if (subscription?.status === "active") {
          stopPolling();
          toast.success("M-PESA payment confirmed. Redirecting to your dashboard.");
          navigate({ to: "/dashboard", replace: true });
        } else if (subscription?.status === "failed" || subscription?.status === "cancelled") {
          const activeId = activeMerchantRequestIdRef.current;
          const activeOrder = activeOrderIdRef.current;
          const statusId = subscription.merchantRequestId ?? null;
          const statusOrder = subscription.orderMatched ?? false;
          if (activeId && statusId && activeId !== statusId) {
            // Ignore stale failures left by a previous retry attempt.
            return;
          }
          if (activeOrder && !statusOrder) {
            // Ignore stale failures for a different order.
            return;
          }
          stopPolling();
          setErrorMessage(subscription.failureMessage || "Safaricom could not complete this payment. You can try again.");
          setStep("error");
        }
      } catch (error) {
        // Continue polling on transient network or Supabase errors.
        if (error instanceof Error && error.message === "Session expired. Please sign in again.") {
          stopPolling();
          setErrorMessage(error.message);
          setStep("error");
        }
      }
    }, 3000);
  };

  const stopPolling = () => {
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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md">
        {step === "phone" && (
          <>
            <Phone className="mx-auto size-12 text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Verify your Phone Number</h2>
            <p className="mt-2 text-muted-foreground">
              Please help us verify your original phone number where we'll be sending jobs and recruitment updates, calls, and Ratiba agreements. 20sh will be auto refunded in case deducted. Visit your E citizen portal for more info.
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
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? <><Loader2 className="animate-spin" /> Sending prompt to your phone...</> : "Verify"}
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
