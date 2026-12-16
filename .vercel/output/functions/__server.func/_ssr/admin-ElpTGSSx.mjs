import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { a as useQueryClient, n as useSuspenseQuery, r as useQuery } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { n as STATUS_COPY, r as adminDataQuery, s as meQuery } from "./queries-BPUNPpuw.mjs";
import { t as cn } from "./utils-DasRa95Z.mjs";
import { t as Input } from "./input-ChZq0wyn.mjs";
import { n as formatKsh, r as formatPay, t as Badge } from "./pay-XzFkylFI.mjs";
import { t as Button } from "./button-i8ez8TPt.mjs";
import { D as ClipboardList, E as Clock, h as PhoneCall, l as ShieldAlert, r as Users, u as Search, y as Lock } from "../_libs/lucide-react.mjs";
import { a as SelectValue, i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select-ESqKoT_7.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as PostJobForm } from "./PostJobForm-B7riDJBC.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as format } from "../_libs/date-fns.mjs";
import { i as TabsTrigger$1, n as TabsContent$1, r as TabsList$1, t as Tabs$1 } from "../_libs/radix-ui__react-tabs.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-ElpTGSSx.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Tabs = Tabs$1;
var TabsList = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsList$1, {
	ref,
	className: cn("inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground", className),
	...props
}));
TabsList.displayName = TabsList$1.displayName;
var TabsTrigger = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger$1, {
	ref,
	className: cn("inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow", className),
	...props
}));
TabsTrigger.displayName = TabsTrigger$1.displayName;
var TabsContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent$1, {
	ref,
	className: cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className),
	...props
}));
TabsContent.displayName = TabsContent$1.displayName;
var Table = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "relative w-full overflow-auto",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("table", {
		ref,
		className: cn("w-full caption-bottom text-sm", className),
		...props
	})
}));
Table.displayName = "Table";
var TableHeader = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
	ref,
	className: cn("[&_tr]:border-b", className),
	...props
}));
TableHeader.displayName = "TableHeader";
var TableBody = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
	ref,
	className: cn("[&_tr:last-child]:border-0", className),
	...props
}));
TableBody.displayName = "TableBody";
var TableFooter = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", {
	ref,
	className: cn("border-t bg-muted/50 font-medium [&>tr]:last:border-b-0", className),
	...props
}));
TableFooter.displayName = "TableFooter";
var TableRow = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
	ref,
	className: cn("border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className),
	...props
}));
TableRow.displayName = "TableRow";
var TableHead = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
	ref,
	className: cn("h-10 px-2 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]", className),
	...props
}));
TableHead.displayName = "TableHead";
var TableCell = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
	ref,
	className: cn("p-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]", className),
	...props
}));
TableCell.displayName = "TableCell";
var TableCaption = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("caption", {
	ref,
	className: cn("mt-4 text-sm text-muted-foreground", className),
	...props
}));
TableCaption.displayName = "TableCaption";
function AdminPage() {
	const { data: me } = useSuspenseQuery(meQuery);
	if (!me.isAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-lg px-4 py-20 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "mx-auto size-10 text-destructive" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-4 text-2xl font-bold",
				children: "Admins only"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-muted-foreground",
				children: "Your account doesn't have access to this page."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				className: "mt-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/dashboard",
					children: "Back to jobs"
				})
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminContent, {});
}
function AdminContent() {
	const { data, isLoading, error } = useQuery(adminDataQuery);
	const queryClient = useQueryClient();
	const [q, setQ] = (0, import_react.useState)("");
	const appsByUser = (0, import_react.useMemo)(() => {
		const m = /* @__PURE__ */ new Map();
		for (const a of data?.applications ?? []) {
			const list = m.get(a.user_id) ?? [];
			if (a.jobs) list.push(a.jobs.title);
			m.set(a.user_id, list);
		}
		return m;
	}, [data]);
	const referralCounts = /* @__PURE__ */ new Map();
	for (const p of data?.profiles ?? []) if (p.referred_by) referralCounts.set(p.referred_by, (referralCounts.get(p.referred_by) ?? 0) + 1);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "mx-auto max-w-6xl px-4 py-10 text-muted-foreground",
		children: "Loading admin data…"
	});
	if (error || !data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "mx-auto max-w-6xl px-4 py-10 text-destructive",
		children: "Could not load admin data."
	});
	const term = q.trim().toLowerCase();
	const profiles = data.profiles.filter((p) => !term || `${p.first_name} ${p.last_name} ${p.email ?? ""} ${p.phone ?? ""} ${p.id_number ?? ""} ${p.county ?? ""} ${p.sub_county ?? ""}`.toLowerCase().includes(term));
	const apps = data.applications.filter((a) => !term || `${a.profiles?.first_name ?? ""} ${a.profiles?.last_name ?? ""} ${a.profiles?.phone ?? ""} ${a.jobs?.title ?? ""} ${a.jobs?.sub_county ?? ""}`.toLowerCase().includes(term));
	const pending = data.applications.filter((a) => a.status === "pending").length;
	const contactable = data.profiles.filter((p) => p.allow_contact).length;
	async function updateStatus(id, status) {
		const { error } = await supabase.from("applications").update({
			status,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		}).eq("id", id);
		if (error) {
			toast.error("Could not update status");
			return;
		}
		toast.success("Status updated");
		queryClient.invalidateQueries({ queryKey: ["admin-data"] });
	}
	async function reviewJob(id, approve) {
		const { error } = await supabase.from("jobs").update(approve ? {
			is_active: true,
			review_status: "approved",
			created_at: (/* @__PURE__ */ new Date()).toISOString()
		} : { review_status: "rejected" }).eq("id", id);
		if (error) {
			toast.error("Could not update the job");
			return;
		}
		toast.success(approve ? "Job approved and live" : "Job rejected");
		queryClient.invalidateQueries({ queryKey: ["admin-data"] });
		queryClient.invalidateQueries({ queryKey: ["jobs"] });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto max-w-7xl px-4 py-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-3xl font-bold",
				children: "Admin panel"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-muted-foreground",
				children: "Everyone who signed up and every job they applied for."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 grid grid-cols-2 gap-3 md:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {}),
						label: "Job seekers",
						value: data.profiles.length
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, {}),
						label: "Applications",
						value: data.applications.length
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {}),
						label: "Pending",
						value: pending
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, {}),
						label: "Allow contact",
						value: contactable
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-4 flex items-start gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "mt-0.5 size-4 shrink-0" }), "Passwords are stored scrambled, so nobody can see them, not even admins. Users can reset a forgotten password themselves."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: q,
					onChange: (e) => setQ(e.target.value),
					placeholder: "Search by name, phone, ID, email, location or job…",
					className: "pl-9"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tabs, {
				defaultValue: "applications",
				className: "mt-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "applications",
							children: [
								"Applications (",
								apps.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "users",
							children: [
								"Users (",
								profiles.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							value: "reviews",
							children: [
								"Job reviews (",
								data.pendingJobs.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
							value: "post",
							children: "Post a job"
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "applications",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto rounded-2xl border bg-card shadow-card",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Applicant" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Phone" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "ID number" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Job applied for" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Job location" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Applied" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Status" })
							] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: apps.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableRow, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								colSpan: 7,
								className: "py-10 text-center text-muted-foreground",
								children: "No applications yet."
							}) }) : apps.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "font-medium",
										children: [
											a.profiles?.first_name,
											" ",
											a.profiles?.last_name
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs text-muted-foreground",
										children: a.profiles?.email
									}),
									a.cover_note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 max-w-xs text-xs italic text-muted-foreground",
										children: [
											"“",
											a.cover_note,
											"”"
										]
									}) : null
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "whitespace-nowrap",
									children: a.profiles?.phone ?? "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: a.profiles?.id_number ?? "—" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-medium",
									children: a.jobs?.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-muted-foreground",
									children: [
										a.jobs?.employer,
										" · ",
										a.jobs ? formatPay(a.jobs.pay_amount, a.jobs.pay_period) : ""
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "whitespace-nowrap",
									children: a.jobs?.sub_county ? `${a.jobs.sub_county}, ${a.jobs.county}` : a.jobs?.county
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "whitespace-nowrap",
									children: format(new Date(a.created_at), "d MMM, h:mm a")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: a.status,
									onValueChange: (v) => updateStatus(a.id, v),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, {
										className: "w-36",
										"aria-label": "Application status",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: Object.entries(STATUS_COPY).map(([k, s]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, {
										value: k,
										children: s.label
									}, k)) })]
								}) })
							] }, a.id)) })] })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "reviews",
						children: data.pendingJobs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground",
							children: "No jobs waiting for review."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "space-y-3",
							children: data.pendingJobs.map((j) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "rounded-2xl border bg-card p-5 shadow-card",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs uppercase tracking-wide text-muted-foreground",
													children: [
														j.category,
														" · ",
														j.job_type
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "text-lg font-semibold",
													children: j.title
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-sm text-muted-foreground",
													children: [
														j.employer,
														" · ",
														j.is_online ? "Online" : `${j.sub_county}, ${j.county}`,
														" · ",
														formatPay(j.pay_amount, j.pay_period)
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "outline",
												onClick: () => reviewJob(j.id, false),
												children: "Reject"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												onClick: () => reviewJob(j.id, true),
												children: "Approve & publish"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-3 text-sm",
										children: j.description
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm text-muted-foreground",
										children: ["Requirements: ", j.requirements]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-3 text-xs text-muted-foreground",
										children: [
											"Posted by ",
											j.profiles?.first_name,
											" ",
											j.profiles?.last_name,
											" · ",
											j.profiles?.phone,
											" · ",
											j.profiles?.email,
											" · ",
											format(new Date(j.created_at), "d MMM, h:mm a")
										]
									})
								]
							}, j.id))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "post",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostJobForm, { asAdmin: true })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContent, {
						value: "users",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto rounded-2xl border bg-card shadow-card",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Name" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "ID number" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Email" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Phone" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Location" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Expected pay" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Contact OK" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Jobs applied for" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Referred" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Joined" })
							] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: profiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableRow, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								colSpan: 10,
								className: "py-10 text-center text-muted-foreground",
								children: "No users yet."
							}) }) : profiles.map((p) => {
								const jobs = appsByUser.get(p.id) ?? [];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
										className: "font-medium",
										children: [
											p.first_name,
											" ",
											p.last_name
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: p.id_number ?? "—" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: p.email }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
										className: "whitespace-nowrap",
										children: p.phone ?? "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
										className: "whitespace-nowrap",
										children: [
											p.sub_county,
											", ",
											p.county
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
										className: "whitespace-nowrap text-sm",
										children: [
											p.expected_daily_pay ? `${formatKsh(p.expected_daily_pay)}/day` : "—",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-muted-foreground",
												children: p.expected_monthly_pay ? `${formatKsh(p.expected_monthly_pay)}/month` : ""
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: p.allow_contact ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "success",
										children: "Yes"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										children: "No"
									}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
										className: "max-w-xs text-sm",
										children: jobs.length ? jobs.join(", ") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "None yet"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
										className: "text-center font-semibold",
										children: referralCounts.get(p.id) ?? 0
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
										className: "whitespace-nowrap",
										children: format(new Date(p.created_at), "d MMM yyyy")
									})
								] }, p.id);
							}) })] })
						})
					})
				]
			})
		]
	});
}
function StatCard({ icon, label, value }) {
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
export { AdminPage as component };
