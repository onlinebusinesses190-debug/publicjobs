import "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { p as require_jsx_runtime } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as cn } from "./utils-DasRa95Z.mjs";
require_react();
var import_jsx_runtime = require_jsx_runtime();
var badgeVariants = cva("inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", {
	variants: { variant: {
		default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
		secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
		destructive: "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
		outline: "text-foreground",
		success: "border-transparent bg-success/15 text-success",
		warning: "border-transparent bg-warning text-warning-foreground",
		highlight: "border-transparent bg-accent text-accent-foreground",
		soft: "border-transparent bg-secondary text-secondary-foreground"
	} },
	defaultVariants: { variant: "default" }
});
function Badge({ className, variant, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(badgeVariants({ variant }), className),
		...props
	});
}
var WORK_DAYS_PER_MONTH = 26;
function formatKsh(amount) {
	return `KSh ${Math.round(amount).toLocaleString("en-KE")}`;
}
function formatPay(amount, period) {
	return `${formatKsh(amount)} / ${period}`;
}
/** Convert any pay period to an approximate daily amount (8-hour day, 6-day week, 26-day month). */
function dailyEquivalent(amount, period) {
	switch (period) {
		case "hour": return amount * 8;
		case "week": return amount / 6;
		case "month": return amount / WORK_DAYS_PER_MONTH;
		default: return amount;
	}
}
/** A job "meets your pay" when its daily equivalent is at least the user's expected daily pay. */
function meetsExpectedPay(amount, period, expectedDaily) {
	if (!expectedDaily || expectedDaily <= 0) return false;
	return dailyEquivalent(amount, period) >= expectedDaily;
}
//#endregion
export { meetsExpectedPay as i, formatKsh as n, formatPay as r, Badge as t };
