export interface NormalizedRect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * Extract line-fragment rectangles from an inline element and normalize
 * them relative to the element's bounding box, optionally expanded by
 * `expand` pixels on each side so dots near edges aren't clipped by the canvas.
 */
export function extractNormalizedRects(
	element: Element,
	expand = 0,
): {
	rects: NormalizedRect[];
	bounds: DOMRect;
} {
	const clientRects = element.getClientRects();
	const bounds = element.getBoundingClientRect();

	if (bounds.width === 0 || bounds.height === 0) {
		return { rects: [], bounds };
	}

	const totalW = bounds.width + expand * 2;
	const totalH = bounds.height + expand * 2;

	const rects: NormalizedRect[] = [];
	for (let i = 0; i < clientRects.length; i++) {
		const r = clientRects[i];
		rects.push({
			x: (r.left - bounds.left + expand) / totalW,
			y: (r.top - bounds.top + expand) / totalH,
			w: r.width / totalW,
			h: r.height / totalH,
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
