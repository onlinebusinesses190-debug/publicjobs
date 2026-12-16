import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { a as useQueryClient, n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { c as myApplicationsQuery, i as jobQuery, n as STATUS_COPY, o as locationLabel, s as meQuery } from "./queries-BPUNPpuw.mjs";
import { i as meetsExpectedPay, r as formatPay, t as Badge } from "./pay-XzFkylFI.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { F as Building2, I as Briefcase, P as CalendarDays, R as ArrowLeft, _ as MapPin, b as LoaderCircle, c as ShieldCheck, k as CircleCheck, n as Wallet, r as Users } from "../_libs/lucide-react.mjs";
import { t as Textarea } from "./textarea-BDcvieoT.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as format } from "../_libs/date-fns.mjs";
import { t as Route } from "./jobs._jobId-D8n0IdqV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/jobs._jobId-DWIwdfbC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function JobPage() {
	const { jobId } = Route.useParams();
	const { data: job } = useSuspenseQuery(jobQuery(jobId));
	const { data: apps } = useSuspenseQuery(myApplicationsQuery);
	const { data: me } = useSuspenseQuery(meQuery);
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const [note, setNote] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	if (!job) return null;
	const existing = apps.find((a) => a.job_id === job.id);
	const goodPay = meetsExpectedPay(job.pay_amount, job.pay_period, me.profile?.expected_daily_pay);
	async function apply() {
		if (!job) return;
		setSubmitting(true);
		const { error } = await supabase.from("applications").insert({
			job_id: job.id,
			user_id: me.userId,
			cover_note: note.trim().slice(0, 1e3) || null
		});
		setSubmitting(false);
		if (error) {
			toast.error(error.code === "23505" ? "You already applied for this job." : "Could not send your application. Try again.");
			return;
		}
		await queryClient.invalidateQueries({ queryKey: ["my-applications"] });
		toast.success("Application sent! Wait for response within 2 business days.");
		navigate({ to: "/applications" });
	}
	const facts = [
		{
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {}),
			label: "Location",
			value: locationLabel(job)
		},
		{
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, {}),
			label: "Pay",
			value: formatPay(job.pay_amount, job.pay_period)
		},
		{
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, {}),
			label: "Job type",
			value: job.job_type
		},
		{
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {}),
			label: "Positions",
			value: String(job.positions)
		},
		{
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {}),
			label: "Posted",
			value: format(new Date(job.created_at), "d MMM yyyy")
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-5xl px-4 py-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/dashboard",
			className: "inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " All jobs"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 grid gap-6 lg:grid-cols-[1fr_340px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "rounded-2xl border bg-card p-6 shadow-card sm:p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "soft",
								children: job.category
							}),
							!job.qualification_required ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "highlight",
								children: "No qualifications needed"
							}) : null,
							goodPay ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "success",
								children: "Meets your expected pay"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-3 text-3xl font-bold",
						children: job.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 flex items-center gap-1.5 text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-4" }),
							" ",
							job.employer
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
						className: "mt-6 grid gap-3 sm:grid-cols-2",
						children: facts.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 rounded-xl bg-surface p-3 [&_svg]:size-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 text-primary",
								children: f.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-xs text-muted-foreground",
								children: f.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-semibold",
								children: f.value
							})] })]
						}, f.label))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-8 text-xl font-bold",
						children: "What you will do"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 leading-relaxed text-foreground/90",
						children: job.description
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-6 text-xl font-bold",
						children: "Requirements"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 leading-relaxed text-foreground/90",
						children: job.requirements
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "h-fit rounded-2xl border bg-card p-6 shadow-card lg:sticky lg:top-24",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Pay"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-3xl font-bold text-primary",
						children: formatPay(job.pay_amount, job.pay_period)
					}),
					existing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 rounded-xl bg-surface p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-2 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-5 text-success" }), " You applied"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: STATUS_COPY[existing.status]?.variant ?? "warning",
								className: "mt-2",
								children: STATUS_COPY[existing.status]?.label ?? existing.status
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-muted-foreground",
								children: STATUS_COPY[existing.status]?.note
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								variant: "outline",
								className: "mt-4 w-full",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/applications",
									children: "View my applications"
								})
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-sm font-medium",
								htmlFor: "note",
								children: "Short message to employer (optional)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								id: "note",
								value: note,
								maxLength: 1e3,
								onChange: (e) => setNote(e.target.value),
								placeholder: "e.g. I have 2 years experience as a waiter in Roysambu and can start Monday.",
								rows: 4
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "hero",
								size: "lg",
								className: "w-full",
								onClick: apply,
								disabled: submitting,
								children: [submitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "animate-spin" }) : null, " Apply now"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Your name, phone and location are shared with the employer."
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-5 flex items-start gap-2 rounded-xl border border-dashed p-3 text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mt-0.5 size-4 shrink-0 text-primary" }), " Applying is free. Never pay anyone to get a job."]
					})
				]
			})]
		})]
	});
}
//#endregion
export { JobPage as component };
