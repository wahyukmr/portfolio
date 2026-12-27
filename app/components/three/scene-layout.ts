export const TECH_ORBIT_INITIAL_ROTATION = -0.32;
export const TECH_ORBIT_ANGULAR_SPEED = 0.034;
export const TECH_ORBIT_TILT: [number, number] = [0.12, 0.045];
export const TECH_ORBIT_CENTER_Y = -0.08;
export const TECH_ORBIT_BOB_AMPLITUDE = 0.012;
export const TECH_ORBIT_BOB_FREQUENCY = 0.28;
export const TECH_ORBIT_DESKTOP_RADIUS_X = 1.94;
export const TECH_ORBIT_DESKTOP_RADIUS_Y = 1.27;

export interface OperatorModelFrame {
	targetHeight: number;
	topY: number;
}

export interface OperatorModelTransform {
	scale: number;
	positionY: number;
	targetHeight: number;
	topY: number;
	bottomY: number;
}

export interface TechOrbitLayout {
	radiusX: number;
	radiusY: number;
	centerY: number;
	depth: number;
}

export interface HeroSceneAnchorRect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface HeroSceneCanvasFrame extends HeroSceneAnchorRect {
	horizontalOverscan: number;
}

export type HeroScenePresentationState =
	"static" | "loading" | "ready" | "fallback";

export interface HeroScenePresentationInput {
	active: boolean;
	anchorVisible: boolean;
	placementReady: boolean;
	rendererReady: boolean;
	shouldLoadScene: boolean;
	failed: boolean;
	webglUnavailable: boolean;
}

const STANDARD_OPERATOR_FRAME: OperatorModelFrame = {
	targetHeight: 5.3,
	topY: 0.94,
};

const COMPACT_OPERATOR_FRAME: OperatorModelFrame = {
	targetHeight: 5.05,
	topY: 0.92,
};

/**
 * Frames the full GLB as a waist-up bust without editing or clipping its mesh.
 * The lower body continues below the Canvas frustum, so the visible silhouette
 * stays clean and the original model remains intact for future reuse.
 */
export function getOperatorModelTransform(
	boundsMinY: number,
	boundsMaxY: number,
	compactViewport: boolean,
): OperatorModelTransform {
	const sourceHeight = boundsMaxY - boundsMinY;
	if (
		!Number.isFinite(sourceHeight) ||
		sourceHeight <= 0 ||
		!Number.isFinite(boundsMinY)
	) {
		throw new Error("The operator GLB does not contain valid vertical bounds.");
	}

	const frame = compactViewport
		? COMPACT_OPERATOR_FRAME
		: STANDARD_OPERATOR_FRAME;
	const scale = frame.targetHeight / sourceHeight;
	const bottomY = frame.topY - frame.targetHeight;

	return {
		scale,
		positionY: bottomY - boundsMinY * scale,
		targetHeight: frame.targetHeight,
		topY: frame.topY,
		bottomY,
	};
}

/**
 * The satellites orbit behind the operator's shoulder silhouette. Compact
 * viewports retain a tighter path while the canvas itself receives horizontal
 * overscan so the model's hands are not clipped by the square visual anchor.
 */
export function getTechOrbitLayout(
	compactViewport: boolean,
	portrait: boolean,
): TechOrbitLayout {
	if (!compactViewport) {
		return {
			radiusX: TECH_ORBIT_DESKTOP_RADIUS_X,
			radiusY: TECH_ORBIT_DESKTOP_RADIUS_Y,
			centerY: TECH_ORBIT_CENTER_Y,
			depth: -0.68,
		};
	}

	return {
		radiusX: portrait ? 1.5 : 1.62,
		radiusY: portrait ? 0.98 : 1.06,
		centerY: TECH_ORBIT_CENTER_Y,
		depth: -0.72,
	};
}

/**
 * Expand the persistent WebGL viewport horizontally without changing its
 * vertical framing. Perspective cameras keep the bust height stable while
 * the wider frustum gives hands and fingers room beyond the visual card.
 */
export function getHeroSceneCanvasFrame(
	anchor: HeroSceneAnchorRect,
	compactViewport: boolean,
	scrollX = 0,
	scrollY = 0,
	viewportWidth = Number.POSITIVE_INFINITY,
): HeroSceneCanvasFrame {
	const left = Number.isFinite(anchor.left) ? anchor.left : 0;
	const top = Number.isFinite(anchor.top) ? anchor.top : 0;
	const width = Number.isFinite(anchor.width) ? Math.max(0, anchor.width) : 0;
	const height = Number.isFinite(anchor.height)
		? Math.max(0, anchor.height)
		: 0;
	const safeScrollX = Number.isFinite(scrollX) ? scrollX : 0;
	const safeScrollY = Number.isFinite(scrollY) ? scrollY : 0;
	const horizontalOverscan = Math.min(
		width * (compactViewport ? 0.075 : 0.135),
		compactViewport ? 28 : 88,
	);
	const documentLeft = left + safeScrollX;
	const desiredLeft = documentLeft - horizontalOverscan;
	const desiredRight = documentLeft + width + horizontalOverscan;

	// The host is rendered outside the clipped hero card. Keep its detached
	// canvas inside the layout viewport, especially when text scaling makes
	// the anchor's visual bounds wider than the available screen.
	const hasViewportLimit = Number.isFinite(viewportWidth) && viewportWidth >= 0;
	const viewportLeft = safeScrollX;
	const viewportRight = viewportLeft + (hasViewportLimit ? viewportWidth : 0);
	const frameLeft = hasViewportLimit
		? Math.max(viewportLeft, desiredLeft)
		: desiredLeft;
	const frameRight = hasViewportLimit
		? Math.min(viewportRight, desiredRight)
		: desiredRight;
	const appliedOverscan = hasViewportLimit
		? Math.max(
				0,
				Math.min(documentLeft - frameLeft, frameRight - (documentLeft + width)),
			)
		: horizontalOverscan;

	return {
		left: frameLeft,
		top: top + safeScrollY,
		width: Math.max(0, frameRight - frameLeft),
		height,
		horizontalOverscan: appliedOverscan,
	};
}

/**
 * The SVG is only replaced after the persistent Canvas can actually be shown
 * over the active Home anchor. Renderer creation alone is not presentation
 * readiness: route state, anchor visibility, and document placement must agree.
 */
export function resolveHeroScenePresentationState({
	active,
	anchorVisible,
	placementReady,
	rendererReady,
	shouldLoadScene,
	failed,
	webglUnavailable,
}: HeroScenePresentationInput): HeroScenePresentationState {
	if (failed || webglUnavailable) return "fallback";
	if (active && anchorVisible && placementReady && rendererReady) {
		return "ready";
	}
	if (active && shouldLoadScene) return "loading";
	return "static";
}
