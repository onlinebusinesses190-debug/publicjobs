import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { a as useQueryClient, r as useQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { s as meQuery, t as CATEGORIES } from "./queries-BPUNPpuw.mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { b as LoaderCircle, p as Plus } from "../_libs/lucide-react.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-ESqKoT_7.mjs";
import { n as KENYA, t as COUNTIES } from "./kenya-1Ge7zFFj.mjs";
import { t as Label } from "./label-Dpwv5iOS.mjs";
import { t as Textarea } from "./textarea-BDcvieoT.mjs";
import { t as Checkbox } from "./checkbox-DuPv9MHC.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { i as stringType, n as coerce, r as objectType, t as booleanType } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/PostJobForm-B7riDJBC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var schema = objectType({
	title: stringType().trim().min(3, "Enter a job title").max(120),
	employer: stringType().trim().min(2, "Enter the employer").max(120),
	category: stringType().min(1, "Choose a category"),
	county: stringType().min(1, "Choose a county"),
	sub_county: stringType(),
	job_type: stringType().min(1),
	pay_amount: coerce.number({ invalid_type_error: "Enter the pay" }).int().min(50, "Enter the pay").max(1e7),
	pay_period: stringType().min(1),
	positions: coerce.number().int().min(1).max(500),
	description: stringType().trim().min(20, "Describe the job (at least 20 characters)").max(2e3),
	requirements: stringType().trim().min(3, "Enter requirements, e.g. No qualifications required").max(1e3),
	qualification_required: booleanType()
});
var initial = {
	title: "",
	employer: "",
	category: "",
	county: "",
	sub_county: "",
	job_type: "Full-time",
	pay_amount: "",
	pay_period: "day",
	positions: "1",
	description: "",
	requirements: "No qualifications required.",
	qualification_required: false
};
function PostJobForm({ asAdmin = false }) {
	const queryClient = useQueryClient();
	const { data: me } = useQuery(meQuery);
	const [f, setF] = (0, import_react.useState)(initial);
	const [errors, setErrors] = (0, import_react.useState)({});
	const [saving, setSaving] = (0, import_react.useState)(false);
	const isOnline = f.county === "Online";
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
	async function submit(e) {
		e.preventDefault();
		const parsed = schema.safeParse(f);
		if (!parsed.success) {
			const errs = {};
			for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
			setErrors(errs);
			return;
		}
		const v = parsed.data;
		if (!isOnline && !v.sub_county) {
			setErrors({ sub_county: "Choose a sub-county" });
			return;
		}
		if (!me) return;
		setSaving(true);
		const { error } = await supabase.from("jobs").insert({
			...v,
			sub_county: isOnline ? null : v.sub_county,
			is_online: isOnline,
			job_type: isOnline && v.job_type === "Full-time" ? "Remote" : v.job_type,
			posted_by: me.userId,
			is_active: asAdmin,
			review_status: asAdmin ? "approved" : "pending"
		});
		setSaving(false);
		if (error) {
			toast.error("Could not post the job");
			return;
		}
		toast.success(asAdmin ? "Job posted. It's live for job seekers now." : "Job sent for review. It goes live once an admin approves it.");
		setF(initial);
		queryClient.invalidateQueries({ queryKey: ["jobs"] });
		queryClient.invalidateQueries({ queryKey: ["my-posted-jobs"] });
	}
	const err = (k) => errors[k] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs font-medium text-destructive",
		children: errors[k]
	}) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: submit,
		className: "space-y-5 rounded-2xl border bg-card p-6 shadow-card",
		noValidate: true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xl font-bold",
				children: "Post a new job"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: asAdmin ? "Jobs you post appear instantly on job seekers' dashboards with a \"New\" label." : "Hiring? Post your job free. Our team checks it, usually within a day, then it goes live for job seekers."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Job title" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: f.title,
								onChange: (e) => set("title", e.target.value),
								placeholder: "e.g. Waiter / Waitress"
							}),
							err("title")
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Employer" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: f.employer,
								onChange: (e) => set("employer", e.target.value),
								placeholder: "e.g. Kasarani Choma Grill"
							}),
							err("employer")
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Category" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: f.category,
								onValueChange: (v) => set("category", v),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
									"aria-label": "Category",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose category" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
									value: c,
									children: c
								}, c)) })]
							}),
							err("category")
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Job type" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
							value: f.job_type,
							onValueChange: (v) => set("job_type", v),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
								"aria-label": "Job type",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: [
								"Full-time",
								"Part-time",
								"Casual",
								"Contract",
								"Remote"
							].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: t,
								children: t
							}, t)) })]
						})]
					}),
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
									"aria-label": "Job county",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Choose county" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, {
									className: "max-h-72",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: "Online",
										children: "Online (remote)"
									}), COUNTIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: c,
										children: c
									}, c))]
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
								disabled: !f.county || isOnline,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
									"aria-label": "Job sub-county",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: isOnline ? "Not needed for online jobs" : "Choose sub-county" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, {
									className: "max-h-72",
									children: (KENYA[f.county] ?? []).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: s,
										children: s
									}, s))
								})]
							}),
							err("sub_county")
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-[1fr_auto] gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Pay (KSh)" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									inputMode: "numeric",
									value: f.pay_amount,
									onChange: (e) => set("pay_amount", e.target.value.replace(/\D/g, "")),
									placeholder: "700"
								}),
								err("pay_amount")
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Per" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								value: f.pay_period,
								onValueChange: (v) => set("pay_period", v),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
									className: "w-28",
									"aria-label": "Pay period",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: [
									"hour",
									"day",
									"week",
									"month"
								].map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
									value: p,
									children: p
								}, p)) })]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Positions" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								inputMode: "numeric",
								value: f.positions,
								onChange: (e) => set("positions", e.target.value.replace(/\D/g, ""))
							}),
							err("positions")
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "What the worker will do" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						rows: 4,
						value: f.description,
						onChange: (e) => set("description", e.target.value),
						placeholder: "Duties, working hours, days off, meals, how and when pay is made…"
					}),
					err("description")
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Requirements" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						rows: 2,
						value: f.requirements,
						onChange: (e) => set("requirements", e.target.value)
					}),
					err("requirements")
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "flex items-center gap-2 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
					checked: f.qualification_required,
					onCheckedChange: (c) => set("qualification_required", c === true),
					"aria-label": "Needs certificate"
				}), "This job needs a certificate, diploma or degree"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				type: "submit",
				variant: "hero",
				disabled: saving,
				children: [
					saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {}),
					" ",
					asAdmin ? "Post job" : "Submit job for review"
				]
			})
		]
	});
}
//#endregion
export { PostJobForm as t };
