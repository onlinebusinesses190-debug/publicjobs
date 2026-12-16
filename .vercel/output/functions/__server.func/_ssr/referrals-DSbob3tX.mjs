import { r as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { n as useSuspenseQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { s as meQuery, u as myReferralsQuery } from "./queries-BPUNPpuw.mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { P as CalendarDays, T as Copy, a as UserPlus, g as MessageCircle, o as TrendingUp, r as Users } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { i as startOfDay, n as formatDistanceToNow, r as format, t as subDays } from "../_libs/date-fns.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/referrals-DSbob3tX.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Count successful referrals per calendar day for the last `days` days (newest first). */
function referralsByDay(joinedAt, days, now = /* @__PURE__ */ new Date()) {
	const counts = /* @__PURE__ */ new Map();
	for (const iso of joinedAt) {
		const key = format(new Date(iso), "yyyy-MM-dd");
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	const today = startOfDay(now);
	return Array.from({ length: days }, (_, i) => {
		const d = subDays(today, i);
		const key = format(d, "yyyy-MM-dd");
		return {
			date: d,
			key,
			count: counts.get(key) ?? 0
		};
	});
}
function inviteLink(origin, code) {
	return `${origin}/r/${encodeURIComponent(code)}`;
}
function ReferralsPage() {
	const { data: me } = useSuspenseQuery(meQuery);
	const { data: referrals } = useSuspenseQuery(myReferralsQuery);
	const [origin, setOrigin] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => setOrigin(window.location.origin), []);
	const code = me.profile?.referral_code ?? "";
	const link = origin && code ? inviteLink(origin, code) : "";
	const days = (0, import_react.useMemo)(() => referralsByDay(referrals.map((r) => r.joined_at), 14), [referrals]);
	const today = days[0]?.count ?? 0;
	const week = days.slice(0, 7).reduce((n, d) => n + d.count, 0);
	const shareText = `Looking for work? Public Jobs Kenya has jobs in every county, many need no qualifications. Join free here: ${link}`;
	async function copy() {
		await navigator.clipboard.writeText(link);
		toast.success("Invite link copied");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "pb-16",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "relative overflow-hidden bg-hero text-primary-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pattern-dots absolute inset-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mx-auto max-w-4xl px-4 py-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "flex items-center gap-2 text-sm font-medium text-primary-foreground/75",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-4" }), " Invite friends"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-3xl font-bold sm:text-4xl",
						children: "Help a friend find work"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-xl text-primary-foreground/80",
						children: "Share your personal link. Every friend who creates an account with it shows up below, day by day."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-col gap-2 sm:flex-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								readOnly: true,
								value: link,
								"aria-label": "Your invite link",
								className: "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "hero",
								onClick: copy,
								disabled: !link,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {}), " Copy link"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								variant: "onDark",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
									target: "_blank",
									rel: "noreferrer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {}), " WhatsApp"]
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-xs text-primary-foreground/70",
						children: ["Your code: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono font-semibold",
							children: code
						})]
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-4xl space-y-8 px-4 pt-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-3 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {}),
							label: "Joined today",
							value: today
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, {}),
							label: "Last 7 days",
							value: week
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {}),
							label: "All time",
							value: referrals.length
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xl font-bold",
						children: "Daily referrals"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Friends who joined with your link, last 14 days"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-4 divide-y rounded-2xl border bg-card shadow-card",
						children: days.map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center justify-between px-5 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm",
								children: i === 0 ? "Today" : i === 1 ? "Yesterday" : format(d.date, "EEE, d MMM")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: d.count > 0 ? "rounded-full bg-success/15 px-3 py-0.5 text-sm font-semibold text-success" : "text-sm text-muted-foreground",
								children: [
									d.count,
									" ",
									d.count === 1 ? "friend" : "friends"
								]
							})]
						}, d.key))
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-xl font-bold",
					children: "Friends who joined"
				}), referrals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground",
					children: "No one has joined with your link yet. Share it on WhatsApp to get started."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-4 grid gap-3 sm:grid-cols-2",
					children: referrals.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "grid size-10 place-items-center rounded-full bg-secondary font-display font-bold text-secondary-foreground",
							children: r.first_name.charAt(0).toUpperCase()
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold",
								children: [
									r.first_name,
									" ",
									r.last_initial,
									"."
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: [
									r.sub_county ? `${r.sub_county}, ` : "",
									r.county,
									" · joined ",
									formatDistanceToNow(new Date(r.joined_at), { addSuffix: true })
								]
							})]
						})]
					}, `${r.joined_at}-${i}`))
				})] })
			]
		})]
	});
}
function Stat({ icon, label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border bg-card p-4 shadow-card [&_svg]:size-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5 text-xs text-muted-foreground",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-primary",
					children: icon
				}),
				" ",
				label
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1 font-display text-2xl font-bold",
			children: value
		})]
	});
}
//#endregion
export { ReferralsPage as component };
