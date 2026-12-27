import { expect, test } from "@playwright/test";

import { cooknifyDetailPath, projectDetailPath } from "./support/routes";

test.describe("editorial project presentation", () => {
	test("shows localized project diagrams with explicit provenance labels", async ({
		page,
	}) => {
		for (const localized of [
			{
				route: "/en/projects",
				caption: "Explanatory diagram",
				count: "2 case studies shown",
			},
			{
				route: "/id/projects",
				caption: "Diagram penjelas",
				count: "2 studi kasus ditampilkan",
			},
		]) {
			await page.goto(localized.route);
			await expect(page.locator(".project-card")).toHaveCount(2);
			await expect(
				page.locator(".project-card__caption").filter({
					hasText: localized.caption,
				}),
			).toHaveCount(2);
			await expect(page.locator(".projects-page__index")).toHaveAttribute(
				"aria-label",
				localized.count,
			);
		}
	});

	test("loads the project cover and explanatory diagram assets", async ({
		page,
	}) => {
		for (const route of [projectDetailPath, cooknifyDetailPath]) {
			await page.goto(route);
			const images = page.locator(
				".case-study__cover-image, .case-study__prose img",
			);
			await expect(images).toHaveCount(2);

			for (let index = 0; index < (await images.count()); index += 1) {
				const image = images.nth(index);
				await image.scrollIntoViewIfNeeded();
				await expect(image).toHaveAttribute("alt", /\S/);
				await expect
					.poll(() =>
						image.evaluate(
							(element) => (element as HTMLImageElement).naturalWidth,
						),
					)
					.toBeGreaterThan(0);
			}
		}
	});

	test("renders project context, contribution, stack, and related case study", async ({
		page,
	}) => {
		await page.goto(projectDetailPath);

		await expect(
			page.getByRole("complementary", { name: "Project details" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "The question behind the prototype" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "How the data moves" }),
		).toBeVisible();
		await expect(page.getByText("React", { exact: true })).toBeVisible();
		await expect(
			page.getByRole("link", { name: "Read the next case study" }),
		).toHaveAttribute("href", "/en/projects/cooknify");
	});

	test("offers a direct GitHub contact path without inventing an email address", async ({
		page,
	}) => {
		await page.goto("/en");

		const contact = page.getByRole("region", {
			name: "Have an idea or want to discuss a project?",
		});
		await expect(contact).toBeVisible();
		const githubLink = contact.getByRole("link", {
			name: "Find me on GitHub",
		});
		await expect(githubLink).toHaveAttribute(
			"href",
			"https://github.com/wahyukmr",
		);
		await expect(githubLink).toHaveAttribute("target", "_blank");
		await expect(githubLink).toHaveAttribute("rel", /noopener/);
		await expect(githubLink).toHaveAttribute("rel", /noreferrer/);
		await expect(
			contact.getByRole("link", { name: "Explore projects" }),
		).toHaveAttribute("href", "/en/projects");
	});

	test("keeps the revised project layout usable on a narrow viewport", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(cooknifyDetailPath);

		await expect(
			page.getByRole("heading", {
				name: "CookNify — Restaurant Catalog Web Application",
				level: 1,
			}),
		).toBeVisible();
		await expect(
			page.getByRole("complementary", { name: "Project details" }),
		).toBeVisible();
		await expect
			.poll(() =>
				page.evaluate(
					() => document.documentElement.scrollWidth - window.innerWidth,
				),
			)
			.toBeLessThanOrEqual(1);
	});
});
