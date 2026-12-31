import { expect, test } from "@playwright/test";

import { installCspTestStylesheet } from "./support/csp-test-stylesheet";
import { supportsWebGL2 } from "./support/webgl";

test("client-side route navigation animates only the localized route content", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/en");

	const supportsViewTransitions = await page.evaluate(
		() => typeof document.startViewTransition === "function",
	);
	expect(supportsViewTransitions).toBe(true);

	// Extend the transition only in this test so the animation event can be observed reliably.
	await installCspTestStylesheet(
		page,
		`
			::view-transition-group(.portfolio-route-transition),
			::view-transition-old(.portfolio-route-transition),
			::view-transition-new(.portfolio-route-transition) {
				animation-duration: 600ms !important;
			}
		`,
	);

	await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		eventStore.__portfolioRouteTransitionAnimations = [];

		window.addEventListener(
			"animationstart",
			(event) => {
				const pseudoElement = (event as AnimationEvent).pseudoElement;
				if (pseudoElement.includes("view-transition")) {
					eventStore.__portfolioRouteTransitionAnimations?.push(pseudoElement);
				}
			},
			true,
		);
	});

	await page
		.getByTestId("mobile-tab-bar")
		.getByRole("link", { name: "Projects" })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(
		page.getByRole("heading", { name: "Projects", exact: true }),
	).toBeVisible();

	await expect
		.poll(
			() =>
				page.evaluate(() => {
					const eventStore = window as Window & {
						__portfolioRouteTransitionAnimations?: string[];
					};
					return eventStore.__portfolioRouteTransitionAnimations ?? [];
				}),
			{ intervals: [100], timeout: 1_500 },
		)
		.toEqual(
			expect.arrayContaining([
				expect.stringMatching(/^::view-transition-new\((?!root\)).+\)$/),
			]),
		);

	const animations = await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		return eventStore.__portfolioRouteTransitionAnimations ?? [];
	});
	expect(
		animations.some((pseudoElement) => pseudoElement.includes("(root)")),
	).toBe(false);
});

test("includes the persistent hero scene in Home route transitions", async ({
	browser,
	page,
}) => {
	if (!(await supportsWebGL2(browser))) {
		test.skip(true, "The Playwright browser does not provide WebGL 2.");
	}

	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/en", { waitUntil: "domcontentloaded" });
	await page.locator(".hero-visual").scrollIntoViewIfNeeded();
	await expect(page.locator(".hero-visual")).toHaveAttribute(
		"data-scene-state",
		"ready",
		{ timeout: 15_000 },
	);
	await expect(page.locator(".hero-scene-host canvas")).toHaveCount(1);

	await installCspTestStylesheet(
		page,
		`
			@keyframes hero-scene-transition-test-exit {
				from { opacity: 1; }
				to { opacity: 0; }
			}

			@keyframes hero-scene-transition-test-enter {
				from { opacity: 0; }
				to { opacity: 1; }
			}

			::view-transition-group(.hero-scene-route-transition) {
				animation-duration: 600ms !important;
			}

			::view-transition-old(.hero-scene-route-transition) {
				animation-name: hero-scene-transition-test-exit !important;
				animation-duration: 600ms !important;
			}

			::view-transition-new(.hero-scene-route-transition) {
				animation-name: hero-scene-transition-test-enter !important;
				animation-duration: 600ms !important;
			}
		`,
	);

	await page.evaluate(() => {
		type HeroSceneTransitionAnimation = {
			animationName: string;
			pseudoElement: string;
		};
		const eventStore = window as Window & {
			__heroSceneTransitionAnimations?: HeroSceneTransitionAnimation[];
		};
		eventStore.__heroSceneTransitionAnimations = [];
		document.addEventListener(
			"animationstart",
			(event) => {
				const animation = event as AnimationEvent;
				if (
					animation.animationName === "hero-scene-transition-test-exit" ||
					animation.animationName === "hero-scene-transition-test-enter"
				) {
					eventStore.__heroSceneTransitionAnimations?.push({
						animationName: animation.animationName,
						pseudoElement: animation.pseudoElement,
					});
				}
			},
			true,
		);
	});

	const readSceneTransitionAnimations = () =>
		page.evaluate(() => {
			type HeroSceneTransitionAnimation = {
				animationName: string;
				pseudoElement: string;
			};
			const eventStore = window as Window & {
				__heroSceneTransitionAnimations?: HeroSceneTransitionAnimation[];
			};
			return eventStore.__heroSceneTransitionAnimations ?? [];
		});

	await page
		.getByRole("navigation", { name: "Primary navigation" })
		.getByRole("link", { name: "Projects", exact: true })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(page.locator(".hero-scene-host")).toHaveAttribute(
		"data-visible",
		"false",
	);

	// AnimationEvent.pseudoElement reports React's generated view-transition name
	// (for example "_t_0_"), not the View Transition Class used by the CSS selector.
	// The test-specific animation name proves the hero-scene class selector matched.
	await expect
		.poll(
			async () =>
				(await readSceneTransitionAnimations()).some(
					(animation) =>
						animation.animationName === "hero-scene-transition-test-exit" &&
						/^::view-transition-old\((?!root\)).+\)$/.test(
							animation.pseudoElement,
						),
				),
			{ intervals: [50, 100, 150], timeout: 1_500 },
		)
		.toBe(true);

	// Wait for the first transition to finish before starting the return navigation.
	await page.evaluate(async () => {
		const transitionDocument = document as Document & {
			activeViewTransition?: { finished: Promise<void> } | null;
		};
		await transitionDocument.activeViewTransition?.finished;
	});

	// Isolate the return navigation from animation events emitted by the exit transition.
	await page.evaluate(() => {
		const eventStore = window as Window & {
			__heroSceneTransitionAnimations?: Array<{
				animationName: string;
				pseudoElement: string;
			}>;
		};
		eventStore.__heroSceneTransitionAnimations = [];
	});

	await page
		.getByRole("navigation", { name: "Primary navigation" })
		.getByRole("link", { name: "Home", exact: true })
		.click();
	await expect(page).toHaveURL(/\/en$/);
	await expect(page.locator(".hero-scene-host")).toHaveAttribute(
		"data-visible",
		"true",
	);

	await expect
		.poll(
			async () =>
				(await readSceneTransitionAnimations()).some(
					(animation) =>
						animation.animationName === "hero-scene-transition-test-enter" &&
						/^::view-transition-new\((?!root\)).+\)$/.test(
							animation.pseudoElement,
						),
				),
			{ intervals: [50, 100, 150], timeout: 1_500 },
		)
		.toBe(true);
});

test("route navigation remains functional when the View Transition API is unavailable", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "connection", {
			configurable: true,
			value: { saveData: true, effectiveType: "4g" },
		});
		Object.defineProperty(document, "startViewTransition", {
			configurable: true,
			value: undefined,
		});
	});

	await page.goto("/en");
	await page.getByRole("link", { name: "Explore selected work" }).click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	await expect(
		page.getByRole("heading", { name: "Projects", exact: true }),
	).toBeVisible();
});

test("route transitions are disabled when reduced motion is requested", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/en");

	await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		eventStore.__portfolioRouteTransitionAnimations = [];
		window.addEventListener(
			"animationstart",
			(event) => {
				const pseudoElement = (event as AnimationEvent).pseudoElement;
				if (pseudoElement.includes("view-transition")) {
					eventStore.__portfolioRouteTransitionAnimations?.push(pseudoElement);
				}
			},
			true,
		);
	});

	await page
		.getByTestId("mobile-tab-bar")
		.getByRole("link", { name: "Projects" })
		.click();
	await expect(page).toHaveURL(/\/en\/projects$/);
	const animations = await page.evaluate(() => {
		const eventStore = window as Window & {
			__portfolioRouteTransitionAnimations?: string[];
		};
		return eventStore.__portfolioRouteTransitionAnimations ?? [];
	});
	expect(animations).toEqual([]);
});
