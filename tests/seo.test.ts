import { describe, expect, it } from "vitest";

import { getProjectSocialCard } from "../app/features/projects/seo/social-cards";
import { createPageMetadata, DEFAULT_SOCIAL_IMAGE } from "../app/lib/seo";

describe("page metadata", () => {
	it("publishes complete Open Graph and Twitter metadata with a same-origin image", () => {
		const metadata = createPageMetadata({
			title: "Portfolio — Wahyu",
			description: "Frontend engineering and digital interfaces.",
			siteUrl: "https://portfolio.example",
		});
		const find = (key: "name" | "property", value: string) =>
			metadata.find((item) => {
				if (key === "name" && "name" in item) return item.name === value;
				if (key === "property" && "property" in item) {
					return item.property === value;
				}
				return false;
			});

		expect(find("property", "og:image")).toMatchObject({
			property: "og:image",
			content: `https://portfolio.example${DEFAULT_SOCIAL_IMAGE}`,
		});
		expect(find("property", "og:image:type")).toMatchObject({
			content: "image/png",
		});
		expect(find("property", "og:image:width")).toMatchObject({
			content: "1200",
		});
		expect(find("property", "og:image:height")).toMatchObject({
			content: "630",
		});
		expect(find("name", "twitter:card")).toMatchObject({
			content: "summary_large_image",
		});
		expect(find("name", "twitter:image:alt")).toMatchObject({
			content: expect.stringContaining("Rose Signal"),
		});
		const indonesianMetadata = createPageMetadata({
			title: "Portfolio — Wahyu",
			description: "Engineering frontend dan antarmuka digital.",
			siteUrl: "https://portfolio.example",
			lang: "id",
		});
		expect(indonesianMetadata).toContainEqual(
			expect.objectContaining({
				name: "twitter:image:alt",
				content: expect.stringContaining("Ilustrasi portfolio"),
			}),
		);
	});

	it("uses localized, project-specific social images for published case studies", () => {
		expect(getProjectSocialCard("cooknify", "en")).toEqual({
			path: "/social/cooknify-case-study-v1.jpg",
			alt: expect.stringContaining("CookNify explanatory interface diagram"),
			type: "image/jpeg",
		});
		expect(getProjectSocialCard("cooknify", "id")?.alt).toContain(
			"Diagram antarmuka penjelas CookNify",
		);
		expect(
			getProjectSocialCard("ecommerce-analytics-dashboard", "en")?.path,
		).toBe("/social/ecommerce-analytics-dashboard-case-study-v1.jpg");
	});

	it("rejects external social image origins", () => {
		expect(() =>
			createPageMetadata({
				title: "Unsafe",
				description: "Unsafe image origin.",
				siteUrl: "https://portfolio.example",
				imagePath: "https://images.example/preview.png",
			}),
		).toThrow(/same origin/);
	});

	it("rejects protocol-relative and decorated image paths", () => {
		for (const imagePath of [
			"//images.example/preview.png",
			"/social/preview.png?token=secret",
			"/social/preview.png#fragment",
		]) {
			expect(() =>
				createPageMetadata({
					title: "Unsafe",
					description: "Unsafe image path.",
					siteUrl: "https://portfolio.example",
					imagePath,
				}),
			).toThrow();
		}
	});

	it("leaves unregistered project cards to the generic SEO fallback", () => {
		expect(getProjectSocialCard("unknown-project", "en")).toBeUndefined();
		expect(getProjectSocialCard("unknown-project", "id")).toBeUndefined();

		const metadata = createPageMetadata({
			title: "Unregistered project",
			description: "A project without a dedicated preview image.",
			siteUrl: "https://portfolio.example",
			lang: "id",
		});
		expect(metadata).toContainEqual(
			expect.objectContaining({
				property: "og:image",
				content: `https://portfolio.example${DEFAULT_SOCIAL_IMAGE}`,
			}),
		);
	});

	it("supports a noindex route without removing its share image metadata", () => {
		const metadata = createPageMetadata({
			title: "Preview only",
			description: "An unindexed preview route.",
			siteUrl: "https://portfolio.example",
			robots: "noindex, nofollow",
		});

		expect(metadata).toContainEqual({
			name: "robots",
			content: "noindex, nofollow",
		});
	});
});
