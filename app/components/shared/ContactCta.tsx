import { ArrowUpRight, GitBranch } from "lucide-react";
import { Link, useParams } from "react-router";

import { DEFAULT_LANG, isSupportedLang } from "~/lib/locale-config";
import { useLocaleTranslation } from "~/lib/use-locale-translation";

export function ContactCta() {
	const { lang } = useParams();
	const { t } = useLocaleTranslation("common");
	const activeLang = isSupportedLang(lang) ? lang : DEFAULT_LANG;

	return (
		<section className="contact-cta" aria-labelledby="contact-cta-title">
			<div className="contact-cta__signal" aria-hidden="true">
				<span />
				<span />
				<span />
			</div>
			<div className="contact-cta__copy">
				<p className="contact-cta__eyebrow">{t("footer.contactEyebrow")}</p>
				<h2 id="contact-cta-title">{t("footer.contactTitle")}</h2>
				<p>{t("footer.contactBody")}</p>
			</div>
			<div className="contact-cta__actions">
				<a
					href="https://github.com/wahyukmr"
					target="_blank"
					rel="noopener noreferrer"
					className="contact-cta__github"
				>
					<GitBranch size={17} aria-hidden="true" />
					{t("footer.githubLink")}
					<ArrowUpRight size={15} aria-hidden="true" />
				</a>
				<Link to={`/${activeLang}/projects`} className="contact-cta__projects">
					{t("footer.projectsLink")}
					<ArrowUpRight size={15} aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
}
