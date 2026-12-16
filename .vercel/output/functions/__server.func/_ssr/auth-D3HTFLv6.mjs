import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { _ as MapPin, b as LoaderCircle, c as ShieldCheck, n as Wallet } from "../_libs/lucide-react.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-ESqKoT_7.mjs";
import { n as KENYA, t as COUNTIES } from "./kenya-1Ge7zFFj.mjs";
import { t as Label } from "./label-Dpwv5iOS.mjs";
import { t as Checkbox } from "./checkbox-DuPv9MHC.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { i as stringType, n as coerce, r as objectType, t as booleanType } from "../_libs/zod.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Route } from "./auth-CUrr-JR_.mjs";
import { t as Logo } from "./Logo-DEa-frmH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-D3HTFLv6.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var kenya_workers_default = "/assets/kenya-workers-C4bdEbu6.jpg";
var phoneRe = /^(?:\+254|254|0)(?:7|1)\d{8}$/;
var signUpSchema = objectType({
	first_name: stringType().trim().min(2, "Enter your first name").max(60),
	last_name: stringType().trim().min(2, "Enter your surname").max(60),
	id_number: stringType().trim().max(10).refine((v) => v === "" || /^\d{6,10}$/.test(v), "ID number should be 6–10 digits"),
	email: stringType().trim().email("Enter a valid email").max(255),
	password: stringType().min(8, "Use at least 8 characters").max(72),
	expected_daily_pay: coerce.number({ invalid_type_error: "Enter an amount" }).int().min(100, "Minimum KSh 100").max(1e5),
	expected_monthly_pay: coerce.number({ invalid_type_error: "Enter an amount" }).int().min(1e3, "Minimum KSh 1,000").max(5e6),
	phone: stringType().trim().refine((v) => phoneRe.test(v.replace(/\s/g, "")), "Use a Kenyan number e.g. 0712 345 678"),
	county: stringType().min(1, "Choose your county"),
	sub_county: stringType().min(1, "Choose your sub-county"),
	allow_contact: booleanType()
});
var empty = {
	first_name: "",
	last_name: "",
	id_number: "",
	email: "",
	password: "",
	expected_daily_pay: "",
	expected_monthly_pay: "",
	phone: "",
	county: "",
	sub_county: "",
	allow_contact: true
};
async function checkSubscriptionStatus(userId) {
	const { data: subs } = await supabase.from("subscriptions").select("status").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
	return { status: subs?.status ?? null };
}
function AuthPage() {
	const navigate = useNavigate();
	const { ref } = Route.useSearch();
	const [mode, setMode] = (0, import_react.useState)("signup");
	const [form, setForm] = (0, import_react.useState)(empty);
	const [errors, setErrors] = (0, import_react.useState)({});
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [checkEmail, setCheckEmail] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const checkSession = async () => {
			const { data } = await supabase.auth.getSession();
			if (!data.session) return;
			const { status } = await checkSubscriptionStatus(data.session.user.id);
			if (status === "active") navigate({
				to: "/dashboard",
				replace: true
			});
			else navigate({
				to: "/verify-phone",
				replace: true
			});
		};
		checkSession();
	}, [navigate]);
	const subCounties = (0, import_react.useMemo)(() => form.county ? KENYA[form.county] ?? [] : [], [form.county]);
	function set(key, value) {
		setForm((f) => ({
			...f,
			[key]: value
		}));
		setErrors((e) => ({
			...e,
			[key]: ""
		}));
	}
	async function handleSignUp(e) {
		e.preventDefault();
		const parsed = signUpSchema.safeParse(form);
		if (!parsed.success) {
			const errs = {};
			for (const issue of parsed.error.issues) errs[String(issue.path[0])] ??= issue.message;
			setErrors(errs);
			toast.error("Please fix the highlighted fields");
			return;
		}
		const v = parsed.data;
		setLoading(true);
		const { data, error } = await supabase.auth.signUp({
			email: v.email,
			password: v.password,
			options: {
				emailRedirectTo: `${window.location.origin}/verify-phone`,
				data: {
					first_name: v.first_name,
					last_name: v.last_name,
					id_number: v.id_number,
					phone: v.phone.replace(/\s/g, ""),
					county: v.county,
					sub_county: v.sub_county,
					expected_daily_pay: String(v.expected_daily_pay),
					expected_monthly_pay: String(v.expected_monthly_pay),
					allow_contact: v.allow_contact ? "true" : "false",
					ref: ref ?? ""
				}
			}
		});
		setLoading(false);
		if (error) {
			toast.error(error.message.includes("registered") ? "This email already has an account. Sign in instead." : error.message);
			return;
		}
		if (data.session) {
			toast.success(`Karibu, ${v.first_name}! Welcome to PS Jobs Portal.`);
			try {
				const token = data.session.access_token;
				const normalizedPhone = v.phone.replace(/\D/g, "");
				const subscribeRes = await fetch(`${{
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
				}["VITE_API_URL"] || "https://publicjobs-jk52.onrender.com"}/api/subscribe`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`
					},
					body: JSON.stringify({
						phone: normalizedPhone,
						userId: data.session.user.id
					})
				});
				if (!subscribeRes.ok) {
					const errData = await subscribeRes.json().catch(() => ({}));
					if (subscribeRes.status === 409) toast.info("Subscription already in progress. Complete the M-PESA authorization on your phone.");
					else toast.error(errData.message || "Could not initiate M-PESA payment. You can activate on the next screen.");
				}
			} catch (err) {
				toast.error(err.message || "Could not initiate M-PESA payment. You can activate on the next screen.");
			}
			navigate({
				to: "/verify-phone",
				replace: true
			});
		} else setCheckEmail(true);
	}
	async function handleForgot() {
		const email = form.email.trim();
		if (!stringType().email().safeParse(email).success) {
			toast.error("Type your email above first, then tap Forgot password");
			return;
		}
		setLoading(true);
		const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
		setLoading(false);
		if (error) {
			toast.error("Could not send the reset email. Try again in a minute.");
			return;
		}
		toast.success("Check your email for a link to set a new password.");
	}
	async function handleSignIn(e) {
		e.preventDefault();
		const email = form.email.trim();
		if (!email || !form.password) {
			toast.error("Enter your email and password");
			return;
		}
		setLoading(true);
		const { error } = await supabase.auth.signInWithPassword({
			email,
			password: form.password
		});
		setLoading(false);
		if (error) {
			toast.error("Wrong email or password");
			return;
		}
		const { data: { user } } = await supabase.auth.getUser();
		if (!user) {
			navigate({
				to: "/auth",
				replace: true
			});
			return;
		}
		const { status } = await checkSubscriptionStatus(user.id);
		if (status === "active") navigate({
			to: "/dashboard",
			replace: true
		});
		else navigate({
			to: "/verify-phone",
			replace: true
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "relative hidden overflow-hidden bg-hero lg:block",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: kenya_workers_default,
					alt: "Kenyan workers: a waitress, delivery rider, guard, nurse, farmer and online worker",
					width: 1024,
					height: 1280,
					className: "absolute inset-0 h-full w-full object-cover opacity-90"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/30 to-transparent" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex h-full flex-col justify-between p-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { onDark: true }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "max-w-md text-primary-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-4xl font-bold leading-tight xl:text-5xl",
								children: "Kazi iko. Find work near you today."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 text-lg text-primary-foreground/80",
								children: "Waiters, drivers, guards, shop attendants, online jobs and professional roles in all 47 counties."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-6 space-y-2 text-sm text-primary-foreground/90",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4 text-highlight" }), " Jobs in your own sub-county"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "size-4 text-highlight" }), " Clear pay on every job"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4 text-highlight" }), " Free to join and apply"]
									})
								]
							})
						]
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "flex min-h-screen flex-col px-4 py-8 sm:px-8 lg:py-12",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-8 lg:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, {})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mx-auto w-full max-w-xl animate-rise",
				children: checkEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border bg-card p-8 text-center shadow-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold",
						children: "Check your email"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-muted-foreground",
						children: [
							"We sent a confirmation link to ",
							form.email,
							". Open it to finish creating your account."
						]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					ref && mode === "signup" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-4 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground",
						children: "🎉 A friend invited you to Public Jobs Kenya"
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-3xl font-bold",
						children: mode === "signup" ? "Create your free account" : "Welcome back"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-muted-foreground",
						children: mode === "signup" ? "Takes 2 minutes. We'll show you jobs that match where you live." : "Sign in to see your jobs and applications."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 grid grid-cols-2 rounded-xl bg-muted p-1",
						children: ["signup", "signin"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setMode(m),
							className: `rounded-lg py-2 text-sm font-semibold transition-colors ${mode === m ? "bg-card text-foreground shadow-card" : "text-muted-foreground"}`,
							children: m === "signup" ? "Create account" : "Sign in"
						}, m))
					}),
					mode === "signin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSignIn,
						className: "mt-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Email",
								error: errors["email"],
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "email",
									autoComplete: "email",
									value: form.email,
									onChange: (e) => set("email", e.target.value),
									placeholder: "you@gmail.com"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Password",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									autoComplete: "current-password",
									value: form.password,
									onChange: (e) => set("password", e.target.value)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleForgot,
								className: "text-sm font-medium text-primary hover:underline",
								disabled: loading,
								children: "Forgot password?"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								variant: "hero",
								size: "lg",
								className: "w-full",
								disabled: loading,
								children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : null, " Sign in"]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSignUp,
						className: "mt-6 space-y-6",
						noValidate: true,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
								title: "About you",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid gap-4 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "First name",
											error: errors["first_name"],
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												value: form.first_name,
												onChange: (e) => set("first_name", e.target.value),
												placeholder: "Wanjiru",
												autoComplete: "given-name"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Surname",
											error: errors["last_name"],
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												value: form.last_name,
												onChange: (e) => set("last_name", e.target.value),
												placeholder: "Kamau",
												autoComplete: "family-name"
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "National ID number (optional)",
										error: errors["id_number"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											inputMode: "numeric",
											value: form.id_number,
											onChange: (e) => set("id_number", e.target.value),
											placeholder: "e.g. 32145678"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Phone number",
										error: errors["phone"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "tel",
											inputMode: "tel",
											value: form.phone,
											onChange: (e) => set("phone", e.target.value),
											placeholder: "0712 345 678",
											autoComplete: "tel"
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, {
								title: "Your account",
								hint: "Use the email you already have and a password you'll remember.",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Email",
									error: errors["email"],
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										autoComplete: "email",
										value: form.email,
										onChange: (e) => set("email", e.target.value),
										placeholder: "you@gmail.com"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Password",
									error: errors["password"],
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "password",
										autoComplete: "new-password",
										value: form.password,
										onChange: (e) => set("password", e.target.value),
										placeholder: "At least 8 characters"
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
								title: "Expected pay",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Per day (KSh)",
										error: errors["expected_daily_pay"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											inputMode: "numeric",
											value: form.expected_daily_pay,
											onChange: (e) => set("expected_daily_pay", e.target.value.replace(/\D/g, "")),
											placeholder: "700"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Per month (KSh)",
										error: errors["expected_monthly_pay"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											inputMode: "numeric",
											value: form.expected_monthly_pay,
											onChange: (e) => set("expected_monthly_pay", e.target.value.replace(/\D/g, "")),
											placeholder: "18000"
										})
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
								title: "Where you live",
								hint: "We'll show jobs in your sub-county first.",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "County",
										error: errors["county"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
											value: form.county,
											onValueChange: (v) => {
												setForm((f) => ({
													...f,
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
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Sub-county",
										error: errors["sub_county"],
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
											value: form.sub_county,
											onValueChange: (v) => set("sub_county", v),
											disabled: !form.county,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
												"aria-label": "Sub-county",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: form.county ? "Choose sub-county" : "Pick county first" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, {
												className: "max-h-72",
												children: subCounties.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
													value: s,
													children: s
												}, s))
											})]
										})
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-3 rounded-xl border bg-surface p-4 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
									checked: form.allow_contact,
									onCheckedChange: (c) => set("allow_contact", c === true),
									className: "mt-0.5",
									"aria-label": "Allow contact"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: "Allow Public Jobs Kenya to contact me"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-muted-foreground",
									children: "By phone call, SMS or email about my applications and new jobs. You can say no and still apply."
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								variant: "hero",
								size: "lg",
								className: "w-full",
								disabled: loading,
								children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : null, " Create account & see jobs"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-center text-xs text-muted-foreground",
								children: "Public Jobs Kenya will never ask you to pay to apply for a job."
							})
						]
					})
				] })
			})]
		})]
	});
}
function Section({ title, hint, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
			className: "font-display text-base font-semibold",
			children: title
		}), hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: hint
		}) : null] }), children]
	});
}
function Field({ label, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, {
				className: "text-sm",
				children: label
			}),
			children,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-destructive",
				children: error
			}) : null
		]
	});
}
//#endregion
export { AuthPage as component };
