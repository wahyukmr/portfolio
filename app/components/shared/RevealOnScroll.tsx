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

		const prefersReducedMotion =
			typeof window.matchMedia !== "function" ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		if (typeof IntersectionObserver === "undefined" || prefersReducedMotion) {
			element.dataset.revealed = "true";
			return;
		}

		element.dataset.revealActive = "true";

		let observer: IntersectionObserver | undefined;
		try {
			observer = new IntersectionObserver(
				([entry]) => {
					if (entry?.isIntersecting) {
						element.dataset.revealed = "true";
						observer?.unobserve(element);
					}
				},
				{
					threshold: 0.1,
					rootMargin: "0px 0px -36px 0px",
				},
			);

			observer.observe(element);
		} catch {
			observer?.disconnect();
			// A partially supported observer must never leave content hidden.
			delete element.dataset.revealActive;
			element.dataset.revealed = "true";
			return;
		}

		return () => observer?.disconnect();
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
