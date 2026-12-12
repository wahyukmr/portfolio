/**
 * Read the attributes from rendered HTML tags without relying on their order.
 * React's server renderer may serialize attributes in a different order from
 * the JSX source, so output verification must compare parsed attributes.
 */
export function parseHtmlAttributes(tagMarkup) {
	const attributes = {};
	const attributePattern = /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

	for (const match of tagMarkup.matchAll(attributePattern)) {
		attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? "";
	}

	return attributes;
}

export function getHtmlTagAttributes(html, tagName) {
	const tagPattern = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
	return Array.from(html.matchAll(tagPattern), (match) =>
		parseHtmlAttributes(match[0]),
	);
}
