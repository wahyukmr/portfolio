import type { SupportedLang } from "../../../lib/locale-config";

export interface ProjectSocialCard {
	readonly path: string;
	readonly alt: string;
	readonly type: "image/jpeg";
}

interface LocalizedSocialCard {
	path: string;
	type: "image/jpeg";
	alt: Readonly<Record<SupportedLang, string>>;
}

/**
 * Feature-owned social preview metadata. Runtime SEO, local static-output
 * verification, and deployment verification all read this single registry.
 */
const projectSocialCards = Object.freeze({
	cooknify: Object.freeze({
		path: "/social/cooknify-case-study-v1.jpg",
		type: "image/jpeg",
		alt: Object.freeze({
			en: "CookNify explanatory interface diagram showing restaurant discovery, search, catalog cards, and offline-ready status.",
			id: "Diagram antarmuka penjelas CookNify yang menunjukkan pencarian restoran, katalog, kartu restoran, dan status offline-ready.",
		}),
	}),
	"ecommerce-analytics-dashboard": Object.freeze({
		path: "/social/ecommerce-analytics-dashboard-case-study-v1.jpg",
		type: "image/jpeg",
		alt: Object.freeze({
			en: "E-commerce analytics diagram showing synthetic event input, worker processing, IndexedDB persistence, and analytical projections.",
			id: "Diagram analitik e-commerce yang menunjukkan input event sintetis, pemrosesan worker, penyimpanan IndexedDB, dan proyeksi analitik.",
		}),
	}),
} satisfies Record<string, LocalizedSocialCard>);

/** A read-only list for tests and release checks; the registry itself stays private. */
export function getProjectSocialCardSlugs(): readonly string[] {
	return Object.freeze(Object.keys(projectSocialCards));
}

export function getProjectSocialCard(
	slug: string,
	lang: SupportedLang,
): ProjectSocialCard | undefined {
	if (!Object.hasOwn(projectSocialCards, slug)) return undefined;
	const card = projectSocialCards[slug as keyof typeof projectSocialCards];
	return Object.freeze({
		path: card.path,
		alt: card.alt[lang],
		type: card.type,
	});
}
