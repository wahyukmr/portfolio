import { useTranslation } from "react-i18next";
import { useParams } from "react-router";

import { fallbackLng, isSupportedLang } from "./i18n";

export function useLocaleTranslation() {
	const { lang } = useParams();
	const activeLang = isSupportedLang(lang) ? lang : fallbackLng;

	return useTranslation("common", { lng: activeLang });
}
