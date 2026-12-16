import { r as __toESM } from "../_runtime.mjs";
import { t as supabase } from "./client-C4fizLdy.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { i as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
import { c as myApplicationsQuery, l as myPostedJobsQuery, s as meQuery, u as myReferralsQuery } from "./queries-BPUNPpuw.mjs";
import { t as Toaster } from "../_libs/sonner.mjs";
import { Vt as redirect, _ as createFileRoute, d as Scripts, f as HeadContent, g as lazyRouteComponent, h as Outlet, m as createRouter, v as createRootRouteWithContext, x as useRouter, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as Route$11 } from "./auth-CUrr-JR_.mjs";
import { t as Route$12 } from "./dashboard-CHs6hyZc.mjs";
import { t as Route$13 } from "./jobs._jobId-D8n0IdqV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-XAl_XJWD.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var styles_default = "/assets/styles-COOPEnLb.css";
var Toaster$1 = ({ ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
		className: "toaster group",
		toastOptions: { classNames: {
			toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
			description: "group-[.toast]:text-muted-foreground",
			actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
			cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
		} },
		...props
	});
};
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const stack = error instanceof Error ? error.stack : void 0;
	window.__lovableReportRuntimeError?.({
		message: describeThrown(error),
		...stack !== void 0 && { stack },
		filename: window.location.pathname
	});
}
var MAX_SERIALIZED_LENGTH = 2e3;
function describeThrown(error) {
	if (error instanceof Response) return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
	if (error instanceof Error) return error.message;
	if (typeof error === "string") return error;
	const { message } = error ?? {};
	if (typeof message === "string" && message.length > 0) return message;
	try {
		return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
	} catch {
		return String(error);
	}
}
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
function ErrorComponent({ error, reset }) {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
}
var Route$10 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "Public Jobs Kenya" },
			{
				name: "description",
				content: "Find jobs near you in every Kenyan county and sub-county."
			},
			{
				name: "author",
				content: "Public Jobs Kenya"
			},
			{
				property: "og:title",
				content: "Public Jobs Kenya"
			},
			{
				property: "og:description",
				content: "Find jobs near you in every Kenyan county and sub-county."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "icon",
				href: "/favicon.ico",
				type: "image/x-icon"
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$10.useRouteContext();
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		const { data } = supabase.auth.onAuthStateChange((event) => {
			if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
			router.invalidate();
			if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
		});
		return () => data.subscription.unsubscribe();
	}, [router, queryClient]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(QueryClientProvider, {
		client: queryClient,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster$1, {
			position: "top-center",
			richColors: true
		})]
	});
}
var Route$9 = createFileRoute("/")({
	beforeLoad: ({ location }) => {
		const ref = location.search["ref"];
		throw redirect({
			to: "/auth",
			search: { ref: typeof ref === "string" ? ref : void 0 }
		});
	},
	head: () => ({ meta: [
		{ title: "Public Jobs Kenya — Find work near you in every county" },
		{
			name: "description",
			content: "Jobs in every Kenyan county and sub-county: waiters, drivers, cleaners, online and professional work. Create a free account and apply today."
		},
		{
			property: "og:title",
			content: "Public Jobs Kenya — Find work near you"
		},
		{
			property: "og:description",
			content: "Hundreds of real jobs across all 47 counties, many with no qualifications needed."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] })
});
var $$splitComponentImporter$7 = () => import("./route-DVOBmjIZ.mjs");
var Route$8 = createFileRoute("/_authenticated")({
	ssr: false,
	beforeLoad: async () => {
		const { data, error } = await supabase.auth.getUser();
		if (error || !data.user) throw redirect({ to: "/auth" });
		const { data: subs } = await supabase.from("subscriptions").select("status").eq("user_id", data.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
		if (!subs || subs.status !== "active") throw redirect({ to: "/verify-phone" });
	},
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
var $$splitComponentImporter$6 = () => import("./reset-password-C7BWUgGs.mjs");
var Route$7 = createFileRoute("/reset-password")({
	head: () => ({ meta: [
		{ title: "Set a new password — Public Jobs Kenya" },
		{
			name: "description",
			content: "Choose a new password for your Public Jobs Kenya account."
		},
		{
			property: "og:title",
			content: "Set a new password — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Choose a new password for your account."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
var $$splitComponentImporter$5 = () => import("./verify-phone-C-mlB33I.mjs");
var Route$6 = createFileRoute("/verify-phone")({ component: lazyRouteComponent($$splitComponentImporter$5, "component") });
var $$splitComponentImporter$4 = () => import("./admin-ElpTGSSx.mjs");
var Route$5 = createFileRoute("/_authenticated/admin")({
	loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
	head: () => ({ meta: [
		{ title: "Admin panel — Public Jobs Kenya" },
		{
			name: "description",
			content: "Manage job seekers and applications."
		},
		{
			property: "og:title",
			content: "Admin panel — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Manage job seekers and applications."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./applications-Depb2gLM.mjs");
var Route$4 = createFileRoute("/_authenticated/applications")({
	loader: ({ context }) => context.queryClient.ensureQueryData(myApplicationsQuery),
	head: () => ({ meta: [
		{ title: "My applications — Public Jobs Kenya" },
		{
			name: "description",
			content: "Track every job you applied for and its status."
		},
		{
			property: "og:title",
			content: "My applications — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Track every job you applied for and its status."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./post-job-_IzEn3hh.mjs");
var Route$3 = createFileRoute("/_authenticated/post-job")({
	loader: async ({ context }) => {
		await Promise.all([context.queryClient.ensureQueryData(meQuery), context.queryClient.ensureQueryData(myPostedJobsQuery)]);
	},
	head: () => ({ meta: [
		{ title: "Post a job — Public Jobs Kenya" },
		{
			name: "description",
			content: "Hiring? Post a job free and reach job seekers in your county."
		},
		{
			property: "og:title",
			content: "Post a job — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Post a job free and reach job seekers near you."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./profile-VznpVxr3.mjs");
var Route$2 = createFileRoute("/_authenticated/profile")({
	loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
	head: () => ({ meta: [
		{ title: "My profile — Public Jobs Kenya" },
		{
			name: "description",
			content: "Update your phone, ID number, location, expected pay and password."
		},
		{
			property: "og:title",
			content: "My profile — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Update your details and password."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./referrals-DSbob3tX.mjs");
var Route$1 = createFileRoute("/_authenticated/referrals")({
	loader: async ({ context }) => {
		await Promise.all([context.queryClient.ensureQueryData(meQuery), context.queryClient.ensureQueryData(myReferralsQuery)]);
	},
	head: () => ({ meta: [
		{ title: "Invite friends — Public Jobs Kenya" },
		{
			name: "description",
			content: "Share your invite link and see the friends who joined each day."
		},
		{
			property: "og:title",
			content: "Invite friends — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Share your invite link and track friends who joined."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var Route = createFileRoute("/r/$code")({
	beforeLoad: ({ params }) => {
		const code = params.code.toLowerCase();
		throw redirect({
			to: "/auth",
			search: { ref: /^[a-z0-9]{6,12}$/.test(code) ? code : void 0 }
		});
	},
	head: () => ({ meta: [
		{ title: "You're invited — Public Jobs Kenya" },
		{
			name: "description",
			content: "A friend invited you to find jobs near you on Public Jobs Kenya. Joining is free."
		},
		{
			property: "og:title",
			content: "You're invited to Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Jobs in every county and sub-county. Joining is free."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] })
});
var IndexRoute = Route$9.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$10
});
var AuthenticatedRouteRoute = Route$8.update({
	id: "/_authenticated",
	getParentRoute: () => Route$10
});
var AuthRoute = Route$11.update({
	id: "/auth",
	path: "/auth",
	getParentRoute: () => Route$10
});
var ResetPasswordRoute = Route$7.update({
	id: "/reset-password",
	path: "/reset-password",
	getParentRoute: () => Route$10
});
var VerifyPhoneRoute = Route$6.update({
	id: "/verify-phone",
	path: "/verify-phone",
	getParentRoute: () => Route$10
});
var AuthenticatedAdminRoute = Route$5.update({
	id: "/admin",
	path: "/admin",
	getParentRoute: () => AuthenticatedRouteRoute
});
var AuthenticatedApplicationsRoute = Route$4.update({
	id: "/applications",
	path: "/applications",
	getParentRoute: () => AuthenticatedRouteRoute
});
var AuthenticatedDashboardRoute = Route$12.update({
	id: "/dashboard",
	path: "/dashboard",
	getParentRoute: () => AuthenticatedRouteRoute
});
var AuthenticatedPostJobRoute = Route$3.update({
	id: "/post-job",
	path: "/post-job",
	getParentRoute: () => AuthenticatedRouteRoute
});
var AuthenticatedProfileRoute = Route$2.update({
	id: "/profile",
	path: "/profile",
	getParentRoute: () => AuthenticatedRouteRoute
});
var AuthenticatedReferralsRoute = Route$1.update({
	id: "/referrals",
	path: "/referrals",
	getParentRoute: () => AuthenticatedRouteRoute
});
var RCodeRoute = Route.update({
	id: "/r/$code",
	path: "/r/$code",
	getParentRoute: () => Route$10
});
var AuthenticatedRouteRouteChildren = {
	AuthenticatedAdminRoute,
	AuthenticatedApplicationsRoute,
	AuthenticatedDashboardRoute,
	AuthenticatedPostJobRoute,
	AuthenticatedProfileRoute,
	AuthenticatedReferralsRoute,
	AuthenticatedJobsJobIdRoute: Route$13.update({
		id: "/jobs/$jobId",
		path: "/jobs/$jobId",
		getParentRoute: () => AuthenticatedRouteRoute
	})
};
var rootRouteChildren = {
	IndexRoute,
	AuthenticatedRouteRoute: AuthenticatedRouteRoute._addFileChildren(AuthenticatedRouteRouteChildren),
	AuthRoute,
	ResetPasswordRoute,
	VerifyPhoneRoute,
	RCodeRoute
};
var routeTree = Route$10._addFileChildren(rootRouteChildren)._addFileTypes();
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
//#endregion
export { getRouter };
