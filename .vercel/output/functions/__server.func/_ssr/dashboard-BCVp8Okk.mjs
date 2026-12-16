import { r as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { a as jobsQuery, c as myApplicationsQuery, o as locationLabel, s as meQuery, t as CATEGORIES, u as myReferralsQuery } from "./queries-BPUNPpuw.mjs";
import { t as cn } from "./utils-DasRa95Z.mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { i as meetsExpectedPay, n as formatKsh, r as formatPay, t as Badge } from "./pay-XzFkylFI.mjs";
import { C as HandHeart, E as Clock, L as ArrowRight, _ as MapPin, a as UserPlus, k as CircleCheck, n as Wallet, r as Users, s as Sparkles, u as Search, w as GraduationCap, x as Laptop } from "../_libs/lucide-react.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-ESqKoT_7.mjs";
import { t as COUNTIES } from "./kenya-1Ge7zFFj.mjs";
import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as formatDistanceToNow } from "../_libs/date-fns.mjs";
import { t as Route } from "./dashboard-CHs6hyZc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/dashboard-BCVp8Okk.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function JobCard({ job, expectedDaily, applied }) {
	const goodPay = meetsExpectedPay(job.pay_amount, job.pay_period, expectedDaily);
	const isNew = Date.now() - new Date(job.created_at).getTime() < 864e5;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to: "/jobs/$jobId",
		params: { jobId: job.id },
		className: "group flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium uppercase tracking-wide text-muted-foreground",
								children: job.category
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "mt-1 text-lg font-semibold leading-snug text-foreground group-hover:text-primary",
								children: job.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm text-muted-foreground",
								children: job.employer
							})
						]
					}),
					isNew && !applied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						variant: "warning",
						className: "shrink-0",
						children: "New"
					}) : null,
					applied ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
						variant: "success",
						className: "shrink-0 gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3" }), " Applied"]
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "flex items-center gap-1.5 text-sm text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4 shrink-0 text-primary" }), locationLabel(job)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-lg bg-secondary px-2.5 py-1 font-display text-base font-bold text-secondary-foreground",
						children: formatPay(job.pay_amount, job.pay_period)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						variant: "outline",
						children: job.job_type
					}),
					!job.qualification_required ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
						variant: "highlight",
						children: "No qualifications needed"
					}) : null,
					goodPay ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
						variant: "success",
						className: "gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-3" }), " Meets your pay"]
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-3.5" }),
						" ",
						job.positions,
						" ",
						job.positions === 1 ? "position" : "positions"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "size-3.5" }),
						" ",
						formatDistanceToNow(new Date(job.created_at), { addSuffix: true })
					]
				})]
			})
		]
	});
}
var FILTERS = [
	{
		key: "all",
		label: "All jobs"
	},
	{
		key: "near",
		label: "Near me"
	},
	{
		key: "noqual",
		label: "No qualifications"
	},
	...CATEGORIES.map((c) => ({
		key: c,
		label: c
	}))
];
function Dashboard() {
	const search = Route.useSearch();
	const navigate = useNavigate({ from: "/dashboard" });
	const { data: me } = useSuspenseQuery(meQuery);
	const homeCounty = me.profile?.county ?? "Nairobi";
	const county = search.county ?? homeCounty;
	const isHome = county === homeCounty;
	const { data: jobs } = useSuspenseQuery(jobsQuery(county));
	const { data: apps } = useSuspenseQuery(myApplicationsQuery);
	const { data: referrals } = useSuspenseQuery(myReferralsQuery);
	const newToday = jobs.filter((j) => Date.now() - new Date(j.created_at).getTime() < 864e5).length;
	const [q, setQ] = (0, import_react.useState)("");
	const cat = search.cat ?? "all";
	const sub = me.profile?.sub_county ?? "";
	const expectedDaily = me.profile?.expected_daily_pay ?? null;
	const appliedIds = (0, import_react.useMemo)(() => new Set(apps.map((a) => a.job_id)), [apps]);
	const filtered = (0, import_react.useMemo)(() => {
		const term = q.trim().toLowerCase();
		return jobs.filter((j) => {
			if (term && !`${j.title} ${j.employer} ${j.sub_county ?? ""} ${j.category}`.toLowerCase().includes(term)) return false;
			if (cat === "all") return true;
			if (cat === "near") return isHome && j.sub_county === sub;
			if (cat === "noqual") return !j.qualification_required;
			return j.category === cat;
		});
	}, [
		jobs,
		q,
		cat,
		isHome,
		sub
	]);
	const local = jobs.filter((j) => !j.is_online);
	const nearCount = isHome ? local.filter((j) => j.sub_county === sub).length : 0;
	const onlineCount = jobs.filter((j) => j.is_online).length;
	const noQualCount = jobs.filter((j) => !j.qualification_required).length;
	const sections = cat === "all" && !q.trim() ? [
		...isHome ? [{
			title: `Right here in ${sub}`,
			subtitle: "Jobs in your own sub-county",
			jobs: local.filter((j) => j.sub_county === sub && j.category !== "Professional")
		}] : [],
		{
			title: isHome ? `More jobs across ${county}` : `Jobs in ${county} County`,
			subtitle: "Casual, full-time and part-time work, many need no papers",
			jobs: local.filter((j) => j.category !== "Professional" && (!isHome || j.sub_county !== sub))
		},
		{
			title: "Online jobs",
			subtitle: "Work from home anywhere in Kenya",
			jobs: jobs.filter((j) => j.is_online)
		},
		{
			title: "Professional jobs",
			subtitle: `Roles for certificate, diploma and degree holders in ${county}`,
			jobs: local.filter((j) => j.category === "Professional")
		}
	] : [{
		title: `${filtered.length} jobs found`,
		subtitle: FILTERS.find((f) => f.key === cat)?.label ?? "",
		jobs: filtered
	}];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "pb-16",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative overflow-hidden bg-hero text-primary-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pattern-dots absolute inset-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative mx-auto max-w-6xl px-4 py-10 sm:py-12",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-medium text-primary-foreground/75",
							children: [
								"Habari, ",
								me.profile?.first_name || "there",
								" 👋"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 text-3xl font-bold sm:text-4xl",
							children: isHome && nearCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								nearCount,
								" jobs open in ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-highlight",
									children: sub
								})
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								local.length,
								" jobs open in ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-highlight",
									children: county
								})
							] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 flex items-center gap-1.5 text-primary-foreground/80",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4" }),
								" ",
								isHome ? `${sub}, ${county} County` : `Browsing ${county} County`
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {}),
									label: "In this county",
									value: local.length
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HandHeart, {}),
									label: "No qualifications",
									value: noQualCount
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, {}),
									label: "Online jobs",
									value: onlineCount
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, {}),
									label: "Your daily target",
									value: expectedDaily ? formatKsh(expectedDaily) : "—"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex flex-wrap items-center gap-3",
							children: [newToday > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2 animate-pulse rounded-full bg-highlight" }),
									" ",
									newToday,
									" new ",
									newToday === 1 ? "job" : "jobs",
									" in the last 24 hours"
								]
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/referrals",
								className: "inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 text-sm font-semibold text-highlight-foreground shadow-card transition hover:brightness-105",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-4" }),
									" ",
									referrals.length,
									" ",
									referrals.length === 1 ? "friend" : "friends",
									" referred · Invite more ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })
								]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-16 z-20 border-b bg-background/90 backdrop-blur",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: q,
							onChange: (e) => setQ(e.target.value),
							placeholder: "Search waiter, driver, Kasarani…",
							className: "pl-9"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: county,
						onValueChange: (v) => navigate({ search: (s) => ({
							...s,
							county: v === homeCounty ? void 0 : v
						}) }),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
							className: "md:w-56",
							"aria-label": "Browse county",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, {
							className: "max-h-72",
							children: COUNTIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
								value: c,
								children: c === homeCounty ? `${c} (my county)` : c
							}, c))
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3",
					children: FILTERS.filter((f) => f.key !== "near" || isHome).map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => navigate({ search: (s) => ({
							...s,
							cat: f.key === "all" ? void 0 : f.key
						}) }),
						className: cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", cat === f.key ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"),
						children: [
							f.key === "Online" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "mr-1 inline size-3.5" }) : null,
							f.key === "Professional" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "mr-1 inline size-3.5" }) : null,
							f.label
						]
					}, f.key))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mx-auto max-w-6xl space-y-12 px-4 pt-8",
				children: sections.filter((s) => s.jobs.length > 0 || sections.length === 1).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-bold",
						children: s.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: s.subtitle
					})]
				}), s.jobs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground",
					children: "No jobs match that yet. Try another category or county."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
					children: s.jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(JobCard, {
						job,
						expectedDaily,
						applied: appliedIds.has(job.id)
					}, job.id))
				})] }, s.title))
			})
		]
	});
}
function Stat({ icon, label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-primary-foreground/15 bg-primary-foreground/10 p-3 backdrop-blur [&_svg]:size-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5 text-xs text-primary-foreground/75",
			children: [
				icon,
				" ",
				label
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 font-display text-xl font-bold",
			children: value
		})]
	});
}
//#endregion
export { Dashboard as component };
