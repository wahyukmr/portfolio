import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import {
	DEFAULT_LANG,
	isSupportedLang,
	SUPPORTED_LANGS,
	type SupportedLang,
} from "./site-config";

export const supportedLngs = SUPPORTED_LANGS;
export const fallbackLng = DEFAULT_LANG;
export { isSupportedLang, type SupportedLang };

export const SITE_URL = __SITE_URL__;

const resources = {
	id: {
		common: {
			meta: {
				homeTitle: "Wahyu Komarudin Hidayah — Web Developer",
				homeDescription:
					"Wahyu Komarudin Hidayah — frontend engineering, antarmuka digital, interaksi, dan sistem browser. Jelajahi studi kasus independen dalam React, TypeScript, dan teknologi web.",
				aboutTitle: "Tentang — Wahyu Komarudin Hidayah",
				aboutDescription:
					"Tentang Wahyu Komarudin Hidayah, pengembang web yang berfokus pada engineering frontend, struktur aplikasi, dan kemampuan browser.",
				projectsTitle: "Proyek — Wahyu Komarudin Hidayah",
				projectsDescription:
					"Studi kasus proyek web dan eksperimen engineering yang dikerjakan Wahyu.",
				notFoundMetaTitle:
					"404: Halaman Tidak Ditemukan — Wahyu Komarudin Hidayah",
			},
			accessibility: { skipToContent: "Lewati ke konten utama" },
			nav: {
				primary: "Navigasi utama",
				home: "Beranda",
				about: "Tentang",
				projects: "Proyek",
				switchLanguage: "Ganti bahasa ke {{language}}",
			},
			hero: {
				eyebrow: "FRONTEND ENGINEERING · DIGITAL CRAFT",
				kicker: "INTERFACE / INTERACTION / SYSTEMS",
				signalCode: "PERSONAL PORTFOLIO  /  001",
				titleLead: "Menyatukan desain,",
				titleAccent: "interaksi, dan engineering.",
				subtitle:
					"Saya berfokus pada frontend engineering—menerjemahkan kebutuhan menjadi antarmuka yang jelas, interaksi yang terasa, dan sistem di sisi browser yang dapat diandalkan. Setiap proyek menjelaskan proses, keputusan, serta batas implementasinya.",
				projectsLink: "Jelajahi karya",
				aboutLink: "Kenali pendekatan saya",
				capabilitiesLabel: "Fokus praktik",
				capabilityOne: "FRONTEND",
				capabilityTwo: "INTERACTION",
				capabilityThree: "BROWSER SYSTEMS",
				visualLabel: "NEXUS OPERATOR",
				visualCaption: "CYBERNETIC CHARACTER  /  CONNECTED CORE",
				scrollCue: "GULIR UNTUK MENJELAJAH",
				principleLabel: "Prinsip kerja",
				principle:
					"Visual yang terarah. Interaksi yang terasa. Implementasi yang dapat ditinjau.",
			},
			projects: {
				sectionLabel: "Karya terpilih",
				featuredTitle: "Proyek pilihan",
				featuredSubtitle:
					"Studi kasus dan proyek yang menunjukkan cara berpikir serta keputusan engineering di balik pengerjaan.",
				featuredLabel: "Unggulan",
				supportingLabel: "Pendukung",
				contributionLabel: "Kontribusi saya",
				coverKind: {
					screenshot: "Tangkapan layar produk",
					illustration: "Ilustrasi konsep, bukan tangkapan layar produk",
					diagram: "Diagram penjelas",
				},
				viewAll: "Lihat semua proyek",
				allTags: "Semua",
				allTitle: "Proyek",
				allSubtitle: "Studi kasus dan eksperimen pengembangan produk digital.",
				empty: "Belum ada proyek yang dipublikasikan.",
				viewDetail: "Baca studi kasus",
				backToProjects: "Kembali ke proyek",
				liveDemo: "Buka demo",
				sourceCode: "Lihat kode sumber",
				techStack: "Teknologi",
				projectCountLabel: "STUDI KASUS",
				projectCount: "{{count}} studi kasus ditampilkan",
				featuredCount: "{{count}} proyek unggulan",
				scopeNote: "Setiap studi kasus mencantumkan kontribusi dan batasannya.",
				caseStudyBreadcrumb: "Navigasi studi kasus",
				independentWorkLabel: "Studi kasus independen",
				projectDetailsLabel: "Detail proyek",
				projectLinks: "Tautan proyek",
				continueExploring: "LANJUTKAN EKSPLORASI",
				readNextCase: "Baca studi kasus berikutnya",
				notFoundTitle: "Proyek tidak ditemukan",
				notFoundDesc: "Studi kasus yang dicari tidak tersedia.",
			},
			projectStatus: {
				"study-case": "Studi kasus",
				"in-progress": "Dalam pengerjaan",
				completed: "Lingkup selesai",
			},
			capabilities: {
				label: "Kapabilitas dalam praktik",
				title: "Engineering frontend yang terlihat dalam proyek",
				intro:
					"Area berikut ditunjukkan melalui implementasi dan keputusan teknis pada studi kasus yang dapat ditinjau.",
				evidenceLink: "Lihat bukti proyek",
				items: {
					interfaces: {
						title: "Antarmuka frontend",
						description:
							"Merancang dan mengimplementasikan antarmuka web dengan hierarki informasi dan alur interaksi yang jelas.",
					},
					data: {
						title: "Antarmuka berbasis data",
						description:
							"Mengubah event commerce sintetis menjadi tampilan metrik produk, pendapatan, funnel, dan retensi.",
					},
					browser: {
						title: "Sistem di sisi browser",
						description:
							"Mengatur pemrosesan melalui Web Workers dan penyimpanan event berbasis IndexedDB di browser.",
					},
					quality: {
						title: "Pengujian dan keandalan UI",
						description:
							"Menambahkan automated testing dan menangani loading, empty, serta error states pada aplikasi.",
					},
				},
			},
			philosophy: {
				label: "Cara membangun",
				title: "Buat pekerjaan bisa diuji, lalu jelaskan batasannya.",
				body: "Saya memecah pekerjaan menjadi bagian yang dapat diuji, menjaga alur data tetap jelas, dan meninjau trade-off dari pendekatan yang dipilih. Studi kasus di portofolio ini menjelaskan apa yang saya implementasikan dan apa yang belum divalidasi.",
				link: "Baca cerita dan pendekatan saya",
			},
			about: {
				label: "Tentang saya",
				title: "Pengembang web dengan fokus pada engineering frontend.",
				intro:
					"Saya Wahyu Komarudin Hidayah. Saya membangun aplikasi web dengan fokus pada antarmuka, struktur aplikasi, dan kemampuan browser. Proyek yang saya tampilkan merupakan studi kasus independen yang menjelaskan keputusan, implementasi, dan batasan di balik pengerjaannya.",
				approachTitle: "Cara saya bekerja",
				approach:
					"Saya memulai dengan memahami masalah, konteks pengguna, dan batasan teknis. Lalu saya menyusun alur, memilih pendekatan yang sepadan, membuat versi yang dapat diuji, dan meninjau hasilnya. Saya menggunakan dokumentasi, pengujian, dan alat bantu secara kritis, serta bertanggung jawab memahami dan memeriksa kode yang saya kerjakan.",
				focusTitle: "Area yang sedang saya kembangkan",
				focus:
					"Fokus saya saat ini adalah engineering frontend dengan React dan TypeScript, struktur aplikasi web, antarmuka berbasis data, serta API browser seperti Web Workers dan IndexedDB. Area-area ini saya praktikkan melalui proyek mandiri dan studi kasus.",
				beliefTitle: "Hal yang saya pegang",
				practiceLabel: "AREA PRAKTIK",
				practiceAreas: [
					"React dan TypeScript",
					"Web Components",
					"Browser APIs",
					"Antarmuka berbasis data",
					"Automated testing",
				],
				nextLabel: "Langkah berikutnya",
				nextTitle: "Lihat pekerjaan.",
				projectsLink: "Jelajahi proyek",
				beliefs: [
					"Pahami masalah sebelum memilih solusi.",
					"Buat keputusan yang bisa dijelaskan, bukan sekadar mengikuti tren.",
					"Ukur kualitas dari kegunaan dan ketepatan, bukan kompleksitas.",
					"Jujur terhadap batasan dan hal yang belum diketahui.",
				],
			},
			theme: { toDark: "Ubah ke mode gelap", toLight: "Ubah ke mode terang" },
			footer: {
				rights: "Hak cipta dilindungi.",
				contactEyebrow: "TERBUKA UNTUK DISKUSI TEKNIS",
				contactTitle: "Punya ide atau ingin membahas sebuah proyek?",
				contactBody:
					"Saya terbuka untuk percakapan tentang antarmuka, frontend engineering, dan eksperimen web. Hubungi saya melalui GitHub atau lihat pekerjaan yang tersedia.",
				githubLink: "Temukan saya di GitHub",
				projectsLink: "Jelajahi proyek",
			},
			error: {
				notFoundCode: "404",
				notFoundTitle: "Halaman tidak ditemukan",
				notFoundDesc: "Halaman yang dicari tidak ada atau telah dipindahkan.",
				serverErrorTitle: "Terjadi kesalahan",
				serverErrorDesc: "Terjadi gangguan saat memuat halaman ini.",
				backHome: "Kembali ke beranda",
			},
		},
	},
	en: {
		common: {
			meta: {
				homeTitle: "Wahyu Komarudin Hidayah — Web Developer",
				homeDescription:
					"Wahyu Komarudin Hidayah — frontend engineering, digital interfaces, interaction, and browser-side systems. Explore independent case studies in React, TypeScript, and web technologies.",
				aboutTitle: "About — Wahyu Komarudin Hidayah",
				aboutDescription:
					"About Wahyu Komarudin Hidayah, a web developer focused on frontend engineering, application structure, and browser capabilities.",
				projectsTitle: "Projects — Wahyu Komarudin Hidayah",
				projectsDescription:
					"Web development case studies and engineering experiments by Wahyu.",
				notFoundMetaTitle: "404: Page Not Found — Wahyu Komarudin Hidayah",
			},
			accessibility: { skipToContent: "Skip to main content" },
			nav: {
				primary: "Primary navigation",
				home: "Home",
				about: "About",
				projects: "Projects",
				switchLanguage: "Switch language to {{language}}",
			},
			hero: {
				eyebrow: "FRONTEND ENGINEERING · DIGITAL CRAFT",
				kicker: "INTERFACE / INTERACTION / SYSTEMS",
				signalCode: "PERSONAL PORTFOLIO  /  001",
				titleLead: "Where interface",
				titleAccent: "meets interaction.",
				subtitle:
					"I focus on frontend engineering—turning requirements into clear interfaces, considered interactions, and dependable browser-side systems. Each project explains its process, decisions, and implementation boundaries.",
				projectsLink: "Explore selected work",
				aboutLink: "How I approach the work",
				capabilitiesLabel: "Practice areas",
				capabilityOne: "FRONTEND",
				capabilityTwo: "INTERACTION",
				capabilityThree: "BROWSER SYSTEMS",
				visualLabel: "NEXUS OPERATOR",
				visualCaption: "CYBERNETIC CHARACTER  /  CONNECTED CORE",
				scrollCue: "SCROLL TO EXPLORE",
				principleLabel: "Working principles",
				principle:
					"Intentional visuals. Considered interactions. Implementation you can inspect.",
			},
			projects: {
				sectionLabel: "Selected work",
				featuredTitle: "Selected projects",
				featuredSubtitle:
					"Case studies and projects that reveal the thinking and engineering decisions behind the work.",
				featuredLabel: "Featured",
				supportingLabel: "Supporting",
				contributionLabel: "My contribution",
				coverKind: {
					screenshot: "Product screenshot",
					illustration: "Concept illustration, not a product screenshot",
					diagram: "Explanatory diagram",
				},
				viewAll: "View all projects",
				allTags: "All",
				allTitle: "Projects",
				allSubtitle:
					"Case studies and experiments in building digital products.",
				empty: "No projects have been published yet.",
				viewDetail: "Read case study",
				backToProjects: "Back to projects",
				liveDemo: "Open demo",
				sourceCode: "View source",
				techStack: "Technologies",
				projectCountLabel: "CASE STUDIES",
				projectCount: "{{count}} case studies shown",
				featuredCount: "{{count}} featured projects",
				scopeNote: "Each case study states its contribution and limitations.",
				caseStudyBreadcrumb: "Case study navigation",
				independentWorkLabel: "Independent case study",
				projectDetailsLabel: "Project details",
				projectLinks: "Project links",
				continueExploring: "CONTINUE EXPLORING",
				readNextCase: "Read the next case study",
				notFoundTitle: "Project not found",
				notFoundDesc: "The requested case study is not available.",
			},
			projectStatus: {
				"study-case": "Case study",
				"in-progress": "In progress",
				completed: "Scope completed",
			},
			capabilities: {
				label: "Capabilities in practice",
				title: "Frontend engineering demonstrated in projects",
				intro:
					"The areas below are grounded in implementation details and technical decisions from the study cases.",
				evidenceLink: "View project evidence",
				items: {
					interfaces: {
						title: "Frontend interfaces",
						description:
							"Designing and implementing web interfaces with clear information hierarchy and interaction flows.",
					},
					data: {
						title: "Data-focused interfaces",
						description:
							"Turning synthetic commerce events into product, revenue, funnel, and retention views.",
					},
					browser: {
						title: "Browser-side systems",
						description:
							"Coordinating Web Workers with IndexedDB-backed event storage to process and persist data in the browser.",
					},
					quality: {
						title: "UI testing and reliability",
						description:
							"Adding automated tests and handling explicit loading, empty, and error states in the applications.",
					},
				},
			},
			philosophy: {
				label: "How I build",
				title: "Make the work testable, then be clear about its limits.",
				body: "I break work into testable parts, keep data flow explicit, and review the trade-offs behind an approach. The case studies explain what I implemented and what has not been validated.",
				link: "Read about my approach",
			},
			about: {
				label: "About me",
				title: "A web developer focused on frontend engineering.",
				intro:
					"I am Wahyu Komarudin Hidayah. I build web applications with an emphasis on interfaces, application structure, and browser capabilities. The projects here are independent study cases that explain the decisions, implementation, and limitations behind the work.",
				approachTitle: "How I work",
				approach:
					"I start by understanding the problem, user context, and technical constraints. Then I map the flow, choose an approach proportionate to the need, build a testable version, and review the result. I use documentation, tests, and supporting tools critically, and remain responsible for understanding and checking the code I work on.",
				focusTitle: "Areas I am developing",
				focus:
					"My current focus is frontend engineering with React and TypeScript, web application structure, data-focused interfaces, and browser APIs such as Web Workers and IndexedDB. I practice these areas through independent projects and study cases.",
				beliefTitle: "Principles I follow",
				practiceLabel: "PRACTICE AREAS",
				practiceAreas: [
					"React and TypeScript",
					"Web Components",
					"Browser APIs",
					"Data-focused interfaces",
					"Automated testing",
				],
				nextLabel: "Next step",
				nextTitle: "Explore the work.",
				projectsLink: "Explore projects",
				beliefs: [
					"Understand the problem before choosing a solution.",
					"Make decisions that can be explained instead of following trends.",
					"Judge quality by usefulness and correctness, not complexity.",
					"Be honest about limitations and unknowns.",
				],
			},
			theme: { toDark: "Switch to dark mode", toLight: "Switch to light mode" },
			footer: {
				rights: "All rights reserved.",
				contactEyebrow: "OPEN TO TECHNICAL CONVERSATIONS",
				contactTitle: "Have an idea or want to discuss a project?",
				contactBody:
					"I am open to conversations about interfaces, frontend engineering, and web experiments. Reach me through GitHub or explore the work available here.",
				githubLink: "Find me on GitHub",
				projectsLink: "Explore projects",
			},
			error: {
				notFoundCode: "404",
				notFoundTitle: "Page not found",
				notFoundDesc:
					"The page you are looking for does not exist or has been moved.",
				serverErrorTitle: "Something went wrong",
				serverErrorDesc: "An error occurred while loading this page.",
				backHome: "Back to home",
			},
		},
	},
};

if (!i18next.isInitialized) {
	i18next.use(initReactI18next).init({
		resources,
		fallbackLng,
		supportedLngs,
		defaultNS: "common",
		interpolation: { escapeValue: false },
	});
}

export default i18next;
