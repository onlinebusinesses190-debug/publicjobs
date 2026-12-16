import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { S as KeyRound, b as LoaderCircle } from "../_libs/lucide-react.mjs";
import { t as Label } from "./label-Dpwv5iOS.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Logo } from "./Logo-DEa-frmH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/reset-password-C7BWUgGs.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ResetPasswordPage() {
	const navigate = useNavigate();
	const [ready, setReady] = (0, import_react.useState)(false);
	const [password, setPassword] = (0, import_react.useState)("");
	const [confirm, setConfirm] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (window.location.hash.includes("type=recovery")) setReady(true);
		const { data } = supabase.auth.onAuthStateChange((event) => {
			if (event === "PASSWORD_RECOVERY") setReady(true);
		});
		return () => data.subscription.unsubscribe();
	}, []);
	async function save(e) {
		e.preventDefault();
		if (password.length < 8) {
			toast.error("Use at least 8 characters");
			return;
		}
		if (password !== confirm) {
			toast.error("Passwords don't match");
			return;
		}
		setSaving(true);
		const { error } = await supabase.auth.updateUser({ password });
		setSaving(false);
		if (error) {
			toast.error(error.message);
			return;
		}
		toast.success("Password updated. You're signed in.");
		const { data: { user } } = await supabase.auth.getUser();
		if (!user) {
			navigate({
				to: "/auth",
				replace: true
			});
			return;
		}
		const { data: subs } = await supabase.from("subscriptions").select("status").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
		if (subs?.status === "active") navigate({
			to: "/dashboard",
			replace: true
		});
		else navigate({
			to: "/verify-phone",
			replace: true
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center px-4 py-10",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { className: "mb-8" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-2xl border bg-card p-6 shadow-card",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "flex items-center gap-2 text-2xl font-bold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-6 text-primary" }), " Set a new password"]
			}), ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: save,
				className: "mt-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "New password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							autoComplete: "new-password",
							value: password,
							onChange: (e) => setPassword(e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Confirm new password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							autoComplete: "new-password",
							value: confirm,
							onChange: (e) => setConfirm(e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						variant: "hero",
						className: "w-full",
						disabled: saving,
						children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : null, " Save new password"]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted-foreground",
				children: "Open this page from the reset link in your email. On the sign-in page, tap \"Forgot password?\" to get a new link."
			})]
		})]
	});
}
//#endregion
export { ResetPasswordPage as component };
