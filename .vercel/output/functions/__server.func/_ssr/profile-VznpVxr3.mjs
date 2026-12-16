import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { a as useQueryClient, n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { s as meQuery } from "./queries-BPUNPpuw.mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { S as KeyRound, b as LoaderCircle, d as Save, i as UserRound, y as Lock } from "../_libs/lucide-react.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-ESqKoT_7.mjs";
import { n as KENYA, t as COUNTIES } from "./kenya-1Ge7zFFj.mjs";
import { t as Label } from "./label-Dpwv5iOS.mjs";
import { t as Checkbox } from "./checkbox-DuPv9MHC.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { i as stringType, n as coerce, r as objectType, t as booleanType } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/profile-VznpVxr3.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var phoneRe = /^(?:\+254|254|0)(?:7|1)\d{8}$/;
var profileSchema = objectType({
	first_name: stringType().trim().min(2, "Enter your first name").max(60),
	last_name: stringType().trim().min(2, "Enter your surname").max(60),
	id_number: stringType().trim().refine((v) => v === "" || /^\d{6,10}$/.test(v), "ID number should be 6–10 digits"),
	phone: stringType().trim().refine((v) => phoneRe.test(v.replace(/\s/g, "")), "Use a Kenyan number e.g. 0712 345 678"),
	county: stringType().min(1, "Choose your county"),
	sub_county: stringType().min(1, "Choose your sub-county"),
	expected_daily_pay: coerce.number().int().min(100, "Minimum KSh 100").max(1e5),
	expected_monthly_pay: coerce.number().int().min(1e3, "Minimum KSh 1,000").max(5e6),
	allow_contact: booleanType()
});
function ProfilePage() {
	const { data: me } = useSuspenseQuery(meQuery);
	const queryClient = useQueryClient();
	const p = me.profile;
	const [f, setF] = (0, import_react.useState)({
		first_name: p?.first_name ?? "",
		last_name: p?.last_name ?? "",
		id_number: p?.id_number ?? "",
		phone: p?.phone ?? "",
		county: p?.county ?? "",
		sub_county: p?.sub_county ?? "",
		expected_daily_pay: String(p?.expected_daily_pay ?? ""),
		expected_monthly_pay: String(p?.expected_monthly_pay ?? ""),
		allow_contact: p?.allow_contact ?? false
	});
	const [errors, setErrors] = (0, import_react.useState)({});
	const [saving, setSaving] = (0, import_react.useState)(false);
	const subs = (0, import_react.useMemo)(() => f.county ? KENYA[f.county] ?? [] : [], [f.county]);
	const [pw, setPw] = (0, import_react.useState)({
		current: "",
		next: "",
		confirm: ""
	});
	const [pwSaving, setPwSaving] = (0, import_react.useState)(false);
	function set(k, v) {
		setF((s) => ({
			...s,
			[k]: v
		}));
		setErrors((e) => ({
			...e,
			[k]: ""
		}));
	}
	async function saveProfile(e) {
		e.preventDefault();
		const parsed = profileSchema.safeParse(f);
		if (!parsed.success) {
			const errs = {};
			for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
			setErrors(errs);
			return;
		}
		const v = parsed.data;
		setSaving(true);
		const { error } = await supabase.from("profiles").update({
			...v,
			id_number: v.id_number || null,
			phone: v.phone.replace(/\s/g, ""),
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		}).eq("id", me.userId);
		setSaving(false);
		if (error) {
			toast.error("Could not save your profile");
			return;
		}
		toast.success("Profile saved");
		queryClient.invalidateQueries({ queryKey: ["me"] });
		queryClient.invalidateQueries({ queryKey: ["jobs"] });
	}
	async function changePassword(e) {
		e.preventDefault();
		if (pw.next.length < 8) {
			toast.error("New password must be at least 8 characters");
			return;
		}
		if (pw.next !== pw.confirm) {
			toast.error("New passwords don't match");
			return;
		}
		setPwSaving(true);
		const { error: signInError } = await supabase.auth.signInWithPassword({
			email: me.email,
			password: pw.current
		});
		if (signInError) {
			setPwSaving(false);
			toast.error("Current password is wrong");
			return;
		}
		const { error } = await supabase.auth.updateUser({
			password: pw.next,
			current_password: pw.current
		});
		setPwSaving(false);
		if (error) {
			toast.error(error.message);
			return;
		}
		setPw({
			current: "",
			next: "",
			confirm: ""
		});
		toast.success("Password changed");
	}
	const err = (k) => errors[k] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs font-medium text-destructive",
		children: errors[k]
	}) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-3xl space-y-8 px-4 py-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "flex items-center gap-2 text-3xl font-bold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-7 text-primary" }), " My profile"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-muted-foreground",
				children: "Keep your details up to date so employers can reach you."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: saveProfile,
				className: "space-y-5 rounded-2xl border bg-card p-6 shadow-card",
				noValidate: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xl font-bold",
						children: "Personal details"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "First name" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: f.first_name,
										onChange: (e) => set("first_name", e.target.value)
									}),
									err("first_name")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Surname" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: f.last_name,
										onChange: (e) => set("last_name", e.target.value)
									}),
									err("last_name")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Email" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: me.email,
										readOnly: true,
										disabled: true,
										"aria-label": "Email"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "Your sign-in email."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Phone number" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "tel",
										value: f.phone,
										onChange: (e) => set("phone", e.target.value),
										placeholder: "0712 345 678"
									}),
									err("phone")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "National ID number (optional)" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										inputMode: "numeric",
										value: f.id_number,
										onChange: (e) => set("id_number", e.target.value)
									}),
									err("id_number")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "County" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
										value: f.county,
										onValueChange: (v) => {
											setF((s) => ({
												...s,
												county: v,
												sub_county: ""
											}));
											setErrors((e) => ({
												...e,
												county: ""
											}));
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
											"aria-label": "County",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose county" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, {
											className: "max-h-72",
											children: COUNTIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
												value: c,
												children: c
											}, c))
										})]
									}),
									err("county")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Sub-county" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
										value: f.sub_county,
										onValueChange: (v) => set("sub_county", v),
										disabled: !f.county,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
											"aria-label": "Sub-county",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose sub-county" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, {
											className: "max-h-72",
											children: subs.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
												value: s,
												children: s
											}, s))
										})]
									}),
									err("sub_county")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Expected pay per day (KSh)" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										inputMode: "numeric",
										value: f.expected_daily_pay,
										onChange: (e) => set("expected_daily_pay", e.target.value.replace(/\D/g, ""))
									}),
									err("expected_daily_pay")
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Expected pay per month (KSh)" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										inputMode: "numeric",
										value: f.expected_monthly_pay,
										onChange: (e) => set("expected_monthly_pay", e.target.value.replace(/\D/g, ""))
									}),
									err("expected_monthly_pay")
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start gap-3 rounded-xl border bg-surface p-4 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
							checked: f.allow_contact,
							onCheckedChange: (c) => set("allow_contact", c === true),
							className: "mt-0.5",
							"aria-label": "Allow contact"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold",
							children: "Allow Public Jobs Kenya to contact me"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-muted-foreground",
							children: "By phone call, SMS or email about my applications and new jobs."
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						variant: "hero",
						disabled: saving,
						children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, {}), " Save profile"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: changePassword,
				className: "space-y-4 rounded-2xl border bg-card p-6 shadow-card",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "flex items-center gap-2 text-xl font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-5 text-primary" }), " Change password"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-4 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Current password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									autoComplete: "current-password",
									value: pw.current,
									onChange: (e) => setPw((s) => ({
										...s,
										current: e.target.value
									}))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "New password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									autoComplete: "new-password",
									value: pw.next,
									onChange: (e) => setPw((s) => ({
										...s,
										next: e.target.value
									}))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Confirm new password" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									autoComplete: "new-password",
									value: pw.confirm,
									onChange: (e) => setPw((s) => ({
										...s,
										confirm: e.target.value
									}))
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "flex items-start gap-2 text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "mt-0.5 size-3.5 shrink-0" }), " Your password is stored scrambled. No one at Public Jobs Kenya can read it."]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						variant: "outline",
						disabled: pwSaving || !pw.current || !pw.next,
						children: [pwSaving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : null, " Update password"]
					})
				]
			})
		]
	});
}
//#endregion
export { ProfilePage as component };
