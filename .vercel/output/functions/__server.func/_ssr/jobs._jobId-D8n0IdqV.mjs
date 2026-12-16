import { c as myApplicationsQuery, i as jobQuery, s as meQuery } from "./queries-BPUNPpuw.mjs";
import { Wt as notFound, _ as createFileRoute, g as lazyRouteComponent } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/jobs._jobId-D8n0IdqV.js
var $$splitComponentImporter = () => import("./jobs._jobId-DWIwdfbC.mjs");
var $$splitNotFoundComponentImporter = () => import("./jobs._jobId-BYrBXPXY.mjs");
var Route = createFileRoute("/_authenticated/jobs/$jobId")({
	loader: async ({ context, params }) => {
		const [job] = await Promise.all([
			context.queryClient.ensureQueryData(jobQuery(params.jobId)),
			context.queryClient.ensureQueryData(myApplicationsQuery),
			context.queryClient.ensureQueryData(meQuery)
		]);
		if (!job) throw notFound();
	},
	head: () => ({ meta: [
		{ title: "Job details — Public Jobs Kenya" },
		{
			name: "description",
			content: "See pay, location and requirements, then apply in one tap."
		},
		{
			property: "og:title",
			content: "Job details — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "See pay, location and requirements, then apply."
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
	notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter, "notFoundComponent"),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route as t };
