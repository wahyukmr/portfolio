import { PRODUCTION_SITE_URL } from "./site-config";

/** Build-time canonical origin, independent from localization/i18next. */
export const SITE_URL =
	typeof __SITE_URL__ === "string" ? __SITE_URL__ : PRODUCTION_SITE_URL;
