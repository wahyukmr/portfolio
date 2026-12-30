import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import { DEFAULT_LANG, SUPPORTED_LANGS } from "./locale-config";
import en from "./translations/en.json";
import id from "./translations/id.json";

export const resources = { en, id } as const;
export type I18nNamespace = keyof typeof resources.en;

if (!i18next.isInitialized) {
	i18next.use(initReactI18next).init({
		resources,
		fallbackLng: DEFAULT_LANG,
		supportedLngs: SUPPORTED_LANGS,
		ns: ["common", "home", "projects", "about"],
		defaultNS: "common",
		interpolation: { escapeValue: false },
	});
}

export default i18next;
