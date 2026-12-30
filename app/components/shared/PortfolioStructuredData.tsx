import { SITE_URL } from "~/lib/site-origin";

const structuredData = {
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "Person",
			"@id": `${SITE_URL}/#person`,
			name: "Wahyu Komarudin Hidayah",
			url: `${SITE_URL}/en`,
			jobTitle: "Web Developer",
			sameAs: ["https://github.com/wahyukmr"],
		},
		{
			"@type": "WebSite",
			"@id": `${SITE_URL}/#website`,
			url: SITE_URL,
			name: "Wahyu Komarudin Hidayah — Portfolio",
			inLanguage: ["en", "id"],
			publisher: { "@id": `${SITE_URL}/#person` },
		},
	],
};

const serializedStructuredData = JSON.stringify(structuredData).replace(
	/</g,
	"\\u003c",
);

export function PortfolioStructuredData() {
	return (
		<script
			type="application/ld+json"
			dangerouslySetInnerHTML={{ __html: serializedStructuredData }}
		/>
	);
}
