import "i18next";

import type en from "./translations/en.json";

declare module "i18next" {
	interface CustomTypeOptions {
		defaultNS: "common";
		resources: typeof en;
		returnNull: false;
	}
}
