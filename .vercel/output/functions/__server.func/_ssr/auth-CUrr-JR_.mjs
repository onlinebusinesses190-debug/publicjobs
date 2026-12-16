import { _ as createFileRoute, g as lazyRouteComponent } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth-CUrr-JR_.js
var $$splitComponentImporter = () => import("./auth-D3HTFLv6.mjs");
var Route = createFileRoute("/auth")({
	validateSearch: (s) => ({ ref: typeof s["ref"] === "string" && /^[a-z0-9]{6,12}$/.test(s["ref"]) ? s["ref"] : void 0 }),
	component: lazyRouteComponent($$splitComponentImporter, "component"),
	head: () => ({ meta: [
		{ title: "Create your account — Public Jobs Kenya" },
		{
			name: "description",
			content: "Sign up free in two minutes and see jobs in your county and sub-county right away."
		},
		{
			property: "og:title",
			content: "Create your account — Public Jobs Kenya"
		},
		{
			property: "og:description",
			content: "Sign up free and apply to jobs near you, online jobs and professional jobs."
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
//#endregion
export { Route as t };
