import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as cn } from "./utils-DasRa95Z.mjs";
import { I as Briefcase } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/Logo-DEa-frmH.js
var import_jsx_runtime = require_jsx_runtime();
function Logo({ className, onDark = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: cn("inline-flex items-center gap-2 font-display text-lg font-bold", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "grid size-9 place-items-center rounded-xl bg-sun text-highlight-foreground shadow-card",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, { className: "size-5" })
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: onDark ? "text-primary-foreground" : "text-foreground",
			children: ["Public Jobs ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: onDark ? "text-highlight" : "text-primary",
				children: "Kenya"
			})]
		})]
	});
}
//#endregion
export { Logo as t };
