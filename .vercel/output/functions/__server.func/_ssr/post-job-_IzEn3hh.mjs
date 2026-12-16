import { n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { l as myPostedJobsQuery, o as locationLabel } from "./queries-BPUNPpuw.mjs";
import { r as formatPay, t as Badge } from "./pay-XzFkylFI.mjs";
import { _ as MapPin } from "../_libs/lucide-react.mjs";
import { t as PostJobForm } from "./PostJobForm-B7riDJBC.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as formatDistanceToNow } from "../_libs/date-fns.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/post-job-_IzEn3hh.js
var import_jsx_runtime = require_jsx_runtime();
var REVIEW = {
	pending: {
		label: "Waiting for review",
		variant: "warning"
	},
	approved: {
		label: "Live",
		variant: "success"
	},
	rejected: {
		label: "Not approved",
		variant: "destructive"
	}
};
function PostJobPage() {
	const { data: jobs } = useSuspenseQuery(myPostedJobsQuery);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_360px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostJobForm, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-xl font-bold",
			children: "Jobs you posted"
		}), jobs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 rounded-2xl border border-dashed bg-card p-6 text-sm text-muted-foreground",
			children: "You haven't posted any jobs yet. Jobs you submit show up here with their review status."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-3 space-y-3",
			children: jobs.map((j) => {
				const r = REVIEW[j.review_status] ?? REVIEW.pending;
				const count = j.applications?.[0]?.count ?? 0;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-2xl border bg-card p-4 shadow-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [j.is_active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/jobs/$jobId",
								params: { jobId: j.id },
								className: "font-semibold hover:text-primary",
								children: j.title
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: j.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: r.variant,
								className: "shrink-0",
								children: r.label
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 flex items-center gap-1 text-xs text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5" }),
								" ",
								locationLabel(j)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm font-semibold",
							children: formatPay(j.pay_amount, j.pay_period)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-xs text-muted-foreground",
							children: [
								"Posted ",
								formatDistanceToNow(new Date(j.created_at), { addSuffix: true }),
								j.review_status === "approved" ? ` · ${count} ${count === 1 ? "applicant" : "applicants"}` : ""
							]
						})
					]
				}, j.id);
			})
		})] })]
	});
}
//#endregion
export { PostJobPage as component };
