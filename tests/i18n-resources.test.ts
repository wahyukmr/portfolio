import { describe, expect, it } from "vitest";

import en from "../app/lib/translations/en.json";
import id from "../app/lib/translations/id.json";

function keyShape(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(() => "array-item");
	if (value && typeof value === "object") {
		return Object.fromEntries(
			Object.entries(value)
				.sort(([left], [right]) => left.localeCompare(right))
				.map(([key, nested]) => [key, keyShape(nested)]),
		);
	}
	return typeof value;
}

describe("localized resource namespaces", () => {
	it("provide matching namespace and translation-key structure for EN and ID", () => {
		expect(keyShape(en)).toEqual(keyShape(id));
	});

	it("separate common chrome from feature-owned editorial copy", () => {
		expect(Object.keys(en)).toEqual(["common", "home", "projects", "about"]);
		expect(en.common).not.toHaveProperty("hero");
		expect(en.common).not.toHaveProperty("projects");
		expect(en.home).toHaveProperty("hero");
		expect(en.projects).toHaveProperty("projects");
		expect(en.about).toHaveProperty("about");
	});
});
