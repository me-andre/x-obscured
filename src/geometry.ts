export interface NormalizedRect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * Extract line-fragment rectangles from an inline element and normalize
 * them relative to the element's bounding box.
 */
export function extractNormalizedRects(element: Element): {
	rects: NormalizedRect[];
	bounds: DOMRect;
} {
	const clientRects = element.getClientRects();
	const bounds = element.getBoundingClientRect();

	if (bounds.width === 0 || bounds.height === 0) {
		return { rects: [], bounds };
	}

	const rects: NormalizedRect[] = [];
	for (let i = 0; i < clientRects.length; i++) {
		const r = clientRects[i];
		rects.push({
			x: (r.left - bounds.left) / bounds.width,
			y: (r.top - bounds.top) / bounds.height,
			w: r.width / bounds.width,
			h: r.height / bounds.height,
		});
	}

	return { rects, bounds };
}

/** Flatten NormalizedRect[] into a new Float32Array of vec4s (x, y, w, h). */
export function rectsToFloat32(rects: NormalizedRect[], maxCount: number): Float32Array {
	const data = new Float32Array(maxCount * 4);
	fillRectsBuffer(data, rects, maxCount);
	return data;
}

/** Write NormalizedRect[] into an existing Float32Array (avoids allocation). */
export function fillRectsBuffer(
	out: Float32Array,
	rects: NormalizedRect[],
	maxCount: number,
): void {
	out.fill(0);
	const count = Math.min(rects.length, maxCount);
	for (let i = 0; i < count; i++) {
		const r = rects[i];
		out[i * 4] = r.x;
		out[i * 4 + 1] = r.y;
		out[i * 4 + 2] = r.w;
		out[i * 4 + 3] = r.h;
	}
}
