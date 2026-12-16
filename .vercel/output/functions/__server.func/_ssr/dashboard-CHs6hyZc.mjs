import { a as jobsQuery, c as myApplicationsQuery, s as meQuery, u as myReferralsQuery } from "./queries-BPUNPpuw.mjs";
import { t as COUNTIES } from "./kenya-1Ge7zFFj.mjs";
import { _ as createFileRoute, g as lazyRouteComponent } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/dashboard-CHs6hyZc.js
var $$splitComponentImporter = () => import("./dashboard-BCVp8Okk.mjs");
var Route = createFileRoute("/_authenticated/dashboard")({
	validateSearch: (s) => ({
		county: typeof s["county"] === "string" && COUNTIES.includes(s["county"]) ? s["county"] : void 0,
		cat: typeof s["cat"] === "string" ? s["cat"] : void 0
	}),
	loaderDeps: ({ search }) => ({ county: search.county }),
	loader: async ({ context, deps }) => {
		const me = await context.queryClient.ensureQueryData(meQuery);
		const county = deps.county ?? me.profile?.county ?? "Nairobi";
		await Promise.all([
			context.queryClient.ensureQueryData(jobsQuery(county)),
			context.queryClient.ensureQueryData(myApplicationsQuery),
			context.queryClient.ensureQueryData(myReferralsQuery)
		]);
	},
	head: () => ({ meta: [
		{ title: "Jobs near you — Public Jobs Kenya" },
		{
			name: "description",
			content: "Browse jobs in your sub-county, county, online and professional roles."
		},
		{
			property: "og:title",
			content: "Jobs near you — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Jobs in your sub-county, online and professional roles."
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
//#endregion
export { Route as t };
