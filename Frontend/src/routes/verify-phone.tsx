import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Phone, CheckCircle2, AlertCircle, RotateCcw } from "lucide-react";

const BACKEND_URL = "https://publicjobs-jk52.onrender.com";

type Step = "phone" | "loading" | "pin" | "success" | "error";

export const Route = createFileRoute("/verify-phone")({
  component: VerifyPhonePage,
});

function VerifyPhonePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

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
        setStep("pin");
        return;
      }
    };
    check();
  }, [navigate]);

  const normalizePhone = (p: string) => {
    const digits = p.replace(/\D/g, "");
    if (digits.startsWith("254") && digits.length === 12) return digits;
    if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
    if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
    return null;
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) { setError("Session expired. Please sign in again."); return; }
    const normalized = normalizePhone(phone);
    if (!normalized) { setError("Invalid Kenyan phone number"); return; }

    setStep("loading");
    setError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) { setError("No session token"); setStep("phone"); return; }

      const res = await fetch(`${BACKEND_URL}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone: normalized }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Subscription failed");
        setStep("phone");
        return;
      }

      setStep("pin");
    } catch (err: any) {
      setError(err.message || "Subscription failed");
      setStep("phone");
    }
  };

  const handleCheckStatus = async () => {
    if (!userId) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) { setError("No session token"); return; }

      const res = await fetch(`${BACKEND_URL}/api/subscribe/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Could not check status");
        return;
      }

      if (data.status === "active") {
        setStep("success");
      } else if (data.status === "failed") {
        setError("Verification failed. Please try again.");
        setStep("error");
      } else {
        setError("Still pending. Complete the M-Pesa payment on your phone, then check again.");
      }
    } catch (err: any) {
      setError(err.message || "Could not check status");
    }
  };

  if (step === "success") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md">
          <CheckCircle2 className="mx-auto size-12 text-success-foreground" />
          <h2 className="mt-4 text-2xl font-bold">Verification successful</h2>
          <p className="mt-2 text-muted-foreground">
            Your phone number is verified. You can now access your dashboard.
          </p>
          <Button onClick={() => navigate({ to: "/dashboard" })} className="mt-6 w-full">
            Go to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md">
        {step === "phone" && (
          <>
            <Phone className="mx-auto size-12 text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Verify your number</h2>
            <p className="mt-2 text-muted-foreground">
              Verify your number to receive SMS updates and job phone calls.
            </p>
            <form onSubmit={handleVerify} className="mt-6 space-y-4">
              <Label>Safaricom phone number</Label>
              <Input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\s/g, ""))}
                placeholder="0712 345 678"
              />
              <p className="text-xs text-muted-foreground">
                KSh 20 will be automatically refunded &mdash; this confirms your number is valid.
              </p>
              <Button type="submit" variant="hero" size="lg" className="w-full">
                Activate
              </Button>
            </form>
          </>
        )}
        {step === "loading" && (
          <>
            <Loader2 className="mx-auto size-12 animate-spin text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Sending verification&hellip;</h2>
            <p className="mt-2 text-muted-foreground">
              Please wait while we initiate the M-Pesa payment.
            </p>
          </>
        )}
        {step === "pin" && (
          <>
            <Phone className="mx-auto size-12 text-primary-foreground" />
            <h2 className="mt-4 text-2xl font-bold">Enter your M-Pesa PIN</h2>
            <p className="mt-2 text-muted-foreground">
              Check your phone. Enter your M-Pesa PIN......
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              KSh 20 will be automatically refunded once verification completes.
            </p>
            <Button onClick={handleCheckStatus} variant="hero" className="mt-6 w-full">
              <RotateCcw className="mr-2 size-4" /> I&rsquo;ve entered my PIN &mdash; check status
            </Button>
          </>
        )}
        {step === "error" && (
          <>
            <AlertCircle className="mx-auto size-12 text-destructive" />
            <h2 className="mt-4 text-2xl font-bold">Verification failed</h2>
            <p className="mt-2 text-muted-foreground">{error}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              You must verify your phone number before accessing the dashboard.
            </p>
            <Button onClick={() => setStep("phone")} variant="hero" className="mt-6 w-full">
              Try again
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
