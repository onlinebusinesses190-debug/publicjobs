import { n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { c as myApplicationsQuery, n as STATUS_COPY, o as locationLabel } from "./queries-BPUNPpuw.mjs";
import { r as formatPay, t as Badge } from "./pay-XzFkylFI.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { E as Clock, _ as MapPin } from "../_libs/lucide-react.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as format } from "../_libs/date-fns.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/applications-Depb2gLM.js
var import_jsx_runtime = require_jsx_runtime();
var PENDING = {
	label: "Pending",
	note: "Wait for response within 2 business days.",
	variant: "warning"
};
function ApplicationsPage() {
	const { data: apps } = useSuspenseQuery(myApplicationsQuery);
	const pending = apps.filter((a) => a.status === "pending").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-4xl px-4 py-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-3xl font-bold",
				children: "My applications"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-muted-foreground",
				children: apps.length === 0 ? "You haven't applied for any job yet." : `${apps.length} applied · ${pending} pending`
			}),
			pending > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex items-start gap-3 rounded-2xl border border-warning bg-warning/40 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "mt-0.5 size-5 shrink-0 text-warning-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-warning-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: "Pending"
					}), " — wait for response within 2 business days. Keep your phone on, employers may call you."]
				})]
			}) : null,
			apps.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8 rounded-2xl border border-dashed bg-card p-10 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground",
					children: "Find a job you like and apply in one tap."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					asChild: true,
					variant: "hero",
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/dashboard",
						children: "Browse jobs"
					})
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-6 space-y-3",
				children: apps.map((a) => {
					const s = STATUS_COPY[a.status] ?? PENDING;
					const job = a.jobs;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "animate-rise rounded-2xl border bg-card p-5 shadow-card",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [job ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/jobs/$jobId",
										params: { jobId: job.id },
										className: "text-lg font-semibold hover:text-primary",
										children: job.title
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-lg font-semibold",
										children: "Job removed"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted-foreground",
										children: job?.employer
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									variant: s.variant,
									className: "text-sm",
									children: s.label
								})]
							}),
							job ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4 text-primary" }),
											" ",
											locationLabel(job)
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: formatPay(job.pay_amount, job.pay_period)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-muted-foreground",
										children: ["Applied ", format(new Date(a.created_at), "d MMM yyyy, h:mm a")]
									})
								]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 rounded-lg bg-surface px-3 py-2 text-sm",
								children: s.note
							})
						]
					}, a.id);
				})
			})
		]
	});
}
//#endregion
export { ApplicationsPage as component };
