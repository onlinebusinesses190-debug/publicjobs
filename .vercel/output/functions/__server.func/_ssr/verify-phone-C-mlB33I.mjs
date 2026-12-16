import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { A as CircleAlert, b as LoaderCircle, f as RotateCcw, m as Phone, t as X } from "../_libs/lucide-react.mjs";
import { t as Label } from "./label-Dpwv5iOS.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/verify-phone-C-mlB33I.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var API_URL = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"TSS_DEV_SERVER": "false",
	"TSS_DEV_SSR_STYLES_BASEPATH": "/",
	"TSS_DEV_SSR_STYLES_ENABLED": "true",
	"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
	"TSS_INLINE_CSS_ENABLED": "false",
	"TSS_ROUTER_BASEPATH": "",
	"TSS_SERVER_FN_BASE": "/_serverFn/",
	"VITE_SUPABASE_PROJECT_ID": "qazyygsxlgaqfanhjema",
	"VITE_SUPABASE_PUBLISHABLE_KEY": "sb_publishable_8JgTGeHTrK9YuFhMVCjIXQ_r4hj603w",
	"VITE_SUPABASE_URL": "https://qazyygsxlgaqfanhjema.supabase.co"
}["VITE_API_URL"] || "https://publicjobs-jk52.onrender.com";
async function getSubscriptionStatus() {
	const { data: { session } } = await supabase.auth.getSession();
	if (!session) throw new Error("Session expired. Please sign in again.");
	const response = await fetch(`${API_URL}/api/subscribe/status`, { headers: { Authorization: `Bearer ${session.access_token}` } });
	const data = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(data.message || "Could not check payment status.");
	return data;
}
function VerifyPhonePage() {
	const navigate = useNavigate();
	const [step, setStep] = (0, import_react.useState)("phone");
	const [phoneNumber, setPhoneNumber] = (0, import_react.useState)("");
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const [errorMessage, setErrorMessage] = (0, import_react.useState)("");
	const [userId, setUserId] = (0, import_react.useState)(null);
	const pollIntervalRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const check = async () => {
			const { data: { user } } = await supabase.auth.getUser();
			if (!user) {
				navigate({
					to: "/auth",
					replace: true
				});
				return;
			}
			setUserId(user.id);
			const { data: subs } = await supabase.from("subscriptions").select("status, phone_number").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
			if (subs?.status === "active") {
				navigate({
					to: "/dashboard",
					replace: true
				});
				return;
			}
			if (subs?.status === "failed" || subs?.status === "cancelled") {
				try {
					const status = await getSubscriptionStatus();
					setErrorMessage(status.failureMessage || "Safaricom could not complete this payment. You can try again.");
				} catch {
					setErrorMessage("Safaricom could not complete this payment. You can try again.");
				}
				setStep("error");
				return;
			}
			if (subs?.status === "pending") {
				setStep("polling");
				startPolling();
				return;
			}
			const { data: profile } = await supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle();
			const profilePhone = normalizePhone(profile?.phone || "");
			if (!profilePhone) {
				setStep("phone");
				return;
			}
			const { data: { session } } = await supabase.auth.getSession();
			if (!session) {
				navigate({
					to: "/auth",
					replace: true
				});
				return;
			}
			setPhoneNumber(profilePhone);
			try {
				const res = await fetch(`${API_URL}/api/subscribe`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${session.access_token}`
					},
					body: JSON.stringify({
						phone: profilePhone,
						userId: user.id
					})
				});
				const data = await res.json();
				if (res.status === 409) {
					setStep("polling");
					startPolling();
					setIsLoading(false);
					return;
				}
				if (!res.ok) {
					setErrorMessage(data.message || "Verification failed");
					setStep("error");
					return;
				}
				setStep("polling");
				startPolling();
			} catch (error) {
				setErrorMessage(error.message || "Could not initiate M-PESA verification");
				setStep("error");
			}
		};
		check();
	}, [navigate]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (pollIntervalRef.current) {
				clearInterval(pollIntervalRef.current);
				pollIntervalRef.current = null;
			}
		};
	}, []);
	const normalizePhone = (p) => {
		const digits = p.replace(/\D/g, "");
		if (digits.startsWith("254") && digits.length === 12) return digits;
		if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
		if (digits.startsWith("7") && digits.length === 9) return `254${digits}`;
		return null;
	};
	const handleVerify = async (e) => {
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
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`
				},
				body: JSON.stringify({
					phone: normalized,
					userId
				})
			});
			const data = await res.json();
			if (res.status === 409) {
				setStep("polling");
				startPolling();
				setIsLoading(false);
				return;
			}
			if (!res.ok) {
				setErrorMessage(data.message || "Verification failed");
				setIsLoading(false);
				return;
			}
			setStep("polling");
			startPolling();
		} catch (err) {
			setErrorMessage(err.message || "Verification failed");
			setIsLoading(false);
		} finally {
			setIsLoading(false);
		}
	};
	const startPolling = () => {
		if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
		pollIntervalRef.current = setInterval(async () => {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session) {
					stopPolling();
					setErrorMessage("Session expired. Please sign in again.");
					setStep("error");
					return;
				}
				const subscription = await getSubscriptionStatus();
				if (subscription?.status === "active") {
					stopPolling();
					toast.success("M-PESA payment confirmed. Redirecting to your dashboard.");
					navigate({
						to: "/dashboard",
						replace: true
					});
				} else if (subscription?.status === "failed" || subscription?.status === "cancelled") {
					stopPolling();
					setErrorMessage(subscription.failureMessage || "Safaricom could not complete this payment. You can try again.");
					setStep("error");
				}
			} catch (error) {
				if (error instanceof Error && error.message === "Session expired. Please sign in again.") {
					stopPolling();
					setErrorMessage(error.message);
					setStep("error");
				}
			}
		}, 3e3);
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen flex-col items-center justify-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-2xl border bg-card p-8 text-center shadow-card w-full max-w-md",
			children: [
				step === "phone" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "mx-auto size-12 text-primary-foreground" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 text-2xl font-bold",
						children: "Verify your Phone Number"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-muted-foreground",
						children: "Please help us verify your original phone number where we'll be sending jobs and recruitment updates, calls, and Ratiba agreements. 20sh will be auto refunded in case deducted. Visit your E citizen portal for more info."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleVerify,
						className: "mt-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Safaricom M-PESA phone number" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "tel",
								inputMode: "tel",
								value: phoneNumber,
								onChange: (e) => setPhoneNumber(e.target.value.replace(/\s/g, "")),
								placeholder: "0712 345 678",
								disabled: isLoading
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Safaricom may ask you to enter your M-PESA PIN to confirm verification."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "hero",
								size: "lg",
								className: "w-full",
								disabled: isLoading,
								children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }), " Sending prompt to your phone..."] }) : "Verify"
							})
						]
					})
				] }),
				step === "polling" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "mx-auto size-12 animate-spin text-primary-foreground" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 text-lg font-semibold",
						children: "Check your phone and enter your M-PESA PIN to complete verification."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						className: "mt-6 w-full",
						onClick: handleCancel,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "mr-2 size-4" }), " Cancel"]
					})
				] }),
				step === "error" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "mx-auto size-12 text-destructive" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-4 text-2xl font-bold",
						children: "Verification failed"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-muted-foreground",
						children: errorMessage
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-muted-foreground",
						children: "You must verify your phone number before accessing the dashboard."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: handleCancel,
						variant: "hero",
						className: "mt-6 w-full",
						children: "Try again"
					})
				] })
			]
		})
	});
}
//#endregion
export { VerifyPhonePage as component };
