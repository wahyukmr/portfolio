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
					"Pengembang web dengan fokus pada engineering frontend dan sistem di sisi browser. Lihat studi kasus independen dalam React, TypeScript, antarmuka berbasis data, dan API browser.",
				aboutTitle: "Tentang — Wahyu Komarudin Hidayah",
				aboutDescription:
					"Tentang Wahyu Komarudin Hidayah, pengembang web yang berfokus pada engineering frontend, struktur aplikasi, dan kemampuan browser.",
				projectsTitle: "Proyek — Wahyu Komarudin Hidayah",
				projectsDescription:
					"Studi kasus proyek web dan eksperimen engineering yang dikerjakan Wahyu.",
				contactTitle: "Kontak — Wahyu Komarudin Hidayah",
				contactDescription:
					"Hubungi Wahyu Komarudin Hidayah dan lihat pekerjaan pengembangan web yang sedang dibangun.",
				notFoundMetaTitle:
					"404: Halaman Tidak Ditemukan — Wahyu Komarudin Hidayah",
			},
			accessibility: { skipToContent: "Lewati ke konten utama" },
			nav: {
				primary: "Navigasi utama",
				home: "Beranda",
				about: "Tentang",
				projects: "Proyek",
				contact: "Kontak",
				openMenu: "Buka menu navigasi",
				closeMenu: "Tutup menu navigasi",
				switchLanguage: "Ganti bahasa ke {{language}}",
			},
			hero: {
				eyebrow: "Pengembang web · Engineering frontend",
				title: "Saya membangun antarmuka web dan sistem di sisi browser.",
				subtitle:
					"Fokus saya adalah engineering frontend: menyusun antarmuka, membentuk perilaku aplikasi, dan memanfaatkan API browser seperti Web Workers dan IndexedDB. Proyek di portofolio ini merupakan studi kasus independen dengan cakupan dan batasan yang dijelaskan secara terbuka.",
				projectsLink: "Jelajahi proyek",
				contactLink: "Hubungi saya",
				principleLabel: "Prinsip kerja",
				principle:
					"Substansi di atas tampilan. Kejelasan di atas kompleksitas. Bukti di atas klaim.",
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
			homeContact: {
				label: "Lanjutkan percakapan",
				title: "Punya masalah atau peluang yang relevan?",
				body: "Mulailah dengan meninjau studi kasus. Jika Anda menemukan portofolio ini melalui Upwork, lanjutkan pertanyaan dan diskusi sebelum kontrak melalui Upwork Messages.",
				link: "Hubungi saya",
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
				nextLabel: "Langkah berikutnya",
				nextTitle: "Lihat pekerjaan atau mulai percakapan.",
				projectsLink: "Jelajahi proyek",
				contactLink: "Hubungi saya",
				beliefs: [
					"Pahami masalah sebelum memilih solusi.",
					"Buat keputusan yang bisa dijelaskan, bukan sekadar mengikuti tren.",
					"Ukur kualitas dari kegunaan dan ketepatan, bukan kompleksitas.",
					"Jujur terhadap batasan dan hal yang belum diketahui.",
				],
			},
			contact: {
				label: "Kontak",
				title: "Mari mulai dari masalah yang layak diselesaikan.",
				body: "Saya terbuka untuk peluang yang relevan dalam pengembangan frontend dan web. Jika Anda menemukan portofolio ini melalui Upwork, gunakan Upwork Messages untuk seluruh pertanyaan dan diskusi sebelum kontrak dimulai.",
				platformNote:
					"Situs ini tidak mempublikasikan alamat email, nomor telepon, atau handle komunikasi langsung. Untuk meninjau pekerjaan, lihat studi kasus dan tautan repository pada setiap proyek.",
				projects: "Lihat studi kasus dan repository",
			},
			theme: { toDark: "Ubah ke mode gelap", toLight: "Ubah ke mode terang" },
			footer: { rights: "Hak cipta dilindungi." },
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
					"Web developer focused on frontend engineering and browser-side systems. Explore independent case studies in React, TypeScript, data-focused interfaces, and browser APIs.",
				aboutTitle: "About — Wahyu Komarudin Hidayah",
				aboutDescription:
					"About Wahyu Komarudin Hidayah, a web developer focused on frontend engineering, application structure, and browser capabilities.",
				projectsTitle: "Projects — Wahyu Komarudin Hidayah",
				projectsDescription:
					"Web development case studies and engineering experiments by Wahyu.",
				contactTitle: "Contact — Wahyu Komarudin Hidayah",
				contactDescription:
					"Get in touch with Wahyu Komarudin Hidayah and explore his ongoing web development work.",
				notFoundMetaTitle: "404: Page Not Found — Wahyu Komarudin Hidayah",
			},
			accessibility: { skipToContent: "Skip to main content" },
			nav: {
				primary: "Primary navigation",
				home: "Home",
				about: "About",
				projects: "Projects",
				contact: "Contact",
				openMenu: "Open navigation menu",
				closeMenu: "Close navigation menu",
				switchLanguage: "Switch language to {{language}}",
			},
			hero: {
				eyebrow: "Web developer · Frontend engineering",
				title: "I build web interfaces and browser-side systems.",
				subtitle:
					"My focus is frontend engineering: structuring interfaces, shaping application behavior, and using browser APIs such as Web Workers and IndexedDB. The projects here are independent study cases, with their scope and limitations described openly.",
				projectsLink: "Explore projects",
				contactLink: "Get in touch",
				principleLabel: "Working principles",
				principle:
					"Substance over appearance. Clarity over complexity. Evidence over claims.",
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
				notFoundTitle: "Project not found",
				notFoundDesc: "The requested case study is not available.",
			},
			projectStatus: {
				"study-case": "Study case",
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
			homeContact: {
				label: "Continue the conversation",
				title: "Have a relevant problem or opportunity?",
				body: "Start by reviewing the case studies. If you found this portfolio through Upwork, keep pre-contract questions and project discussions in Upwork Messages.",
				link: "Get in touch",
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
				nextLabel: "Next step",
				nextTitle: "Explore the work or start a conversation.",
				projectsLink: "Explore projects",
				contactLink: "Get in touch",
				beliefs: [
					"Understand the problem before choosing a solution.",
					"Make decisions that can be explained instead of following trends.",
					"Judge quality by usefulness and correctness, not complexity.",
					"Be honest about limitations and unknowns.",
				],
			},
			contact: {
				label: "Contact",
				title: "Start with a problem worth solving.",
				body: "I am open to relevant frontend and web development opportunities. If you found this portfolio through Upwork, use Upwork Messages for all questions and project discussions before a contract starts.",
				platformNote:
					"This site does not publish an email address, phone number, or direct messaging handle. To review my work, see the case studies and repository links on each project.",
				projects: "Review case studies and repositories",
			},
			theme: { toDark: "Switch to dark mode", toLight: "Switch to light mode" },
			footer: { rights: "All rights reserved." },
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
