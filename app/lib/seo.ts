import type { SupportedLang } from "./locale-config";

export type RobotsPolicy = "index, follow" | "noindex, nofollow";
export type MetadataLanguage = SupportedLang;

export interface PageMetadataOptions {
	title: string;
	description: string;
	siteUrl: string;
	robots?: RobotsPolicy;
	lang?: MetadataLanguage;
	imagePath?: string;
	imageAlt?: string;
	imageType?: "image/png" | "image/jpeg";
}

export const DEFAULT_SOCIAL_IMAGE = "/social/rose-signal-v1.png";
export const DEFAULT_SOCIAL_IMAGE_ALT: Record<SupportedLang, string> = {
	en: "Rose Signal portfolio artwork featuring a faceless cybernetic operator and interconnected pink-lit geometry.",
	id: "Ilustrasi portfolio Rose Signal dengan operator sibernetik tanpa wajah dan struktur geometris berpendar merah muda.",
};

function resolveSameOriginImage(siteUrl: string, imagePath: string): string {
	const origin = new URL(siteUrl);
	if (!imagePath.startsWith("/") || imagePath.startsWith("//")) {
		throw new Error(
			"Social preview images must use an absolute path on the configured same origin.",
		);
	}

	const imageUrl = new URL(imagePath, origin);
	if (
		imageUrl.origin !== origin.origin ||
		imageUrl.username ||
		imageUrl.password ||
		imageUrl.search ||
		imageUrl.hash
	) {
		throw new Error(
			"Social preview images must use the configured site origin.",
		);
	}

	return imageUrl.toString();
}

export function createPageMetadata({
	title,
	description,
	siteUrl,
	robots = "index, follow",
	lang = "en",
	imagePath = DEFAULT_SOCIAL_IMAGE,
	imageAlt,
	imageType = "image/png",
}: PageMetadataOptions) {
	const imageUrl = resolveSameOriginImage(siteUrl, imagePath);
	const resolvedImageAlt = imageAlt ?? DEFAULT_SOCIAL_IMAGE_ALT[lang];

	return [
		{ title },
		{ name: "robots", content: robots },
		{ name: "description", content: description },
		{ property: "og:title", content: title },
		{ property: "og:description", content: description },
		{ property: "og:image", content: imageUrl },
		{ property: "og:image:secure_url", content: imageUrl },
		{ property: "og:image:type", content: imageType },
		{ property: "og:image:width", content: "1200" },
		{ property: "og:image:height", content: "630" },
		{ property: "og:image:alt", content: resolvedImageAlt },
		{ name: "twitter:card", content: "summary_large_image" },
		{ name: "twitter:title", content: title },
		{ name: "twitter:description", content: description },
		{ name: "twitter:image", content: imageUrl },
		{ name: "twitter:image:alt", content: resolvedImageAlt },
	];
}
