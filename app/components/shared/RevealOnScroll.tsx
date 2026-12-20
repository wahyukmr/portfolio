import { type ReactNode, useEffect, useRef } from "react";

interface RevealOnScrollProps {
	children: ReactNode;
	className?: string;
	delayMs?: number;
}

export function RevealOnScroll({
	children,
	className = "",
	delayMs = 0,
}: RevealOnScrollProps) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const element = ref.current;
		if (!element) return;

		if (
			typeof IntersectionObserver === "undefined" ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		) {
			element.dataset.revealed = "true";
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					element.dataset.revealed = "true";
					observer.unobserve(element);
				}
			},
			{
				threshold: 0.1,
				rootMargin: "0px 0px -36px 0px",
			},
		);

		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	return (
		<div
			ref={ref}
			data-reveal=""
			style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
			className={className}
		>
			{children}
		</div>
	);
}
