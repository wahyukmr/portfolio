import { useTranslation } from "react-i18next";
import { useParams } from "react-router";

import type { I18nNamespace } from "./i18n";
import { DEFAULT_LANG, isSupportedLang } from "./locale-config";

export function useLocaleTranslation(namespace: I18nNamespace = "common") {
	const { lang } = useParams();
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;

	return useTranslation(namespace, { lng: activeLang });
}
