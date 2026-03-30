import { describe, expect, it } from "vitest";
import { type NormalizedRect, rectsToFloat32 } from "../geometry";

describe("rectsToFloat32", () => {
	it("converts a single rect to float32 array", () => {
		const rects: NormalizedRect[] = [{ x: 0.1, y: 0.2, w: 0.5, h: 0.3 }];
		const result = rectsToFloat32(rects, 4);

		expect(result.length).toBe(16); // 4 rects × 4 floats
		expect(result[0]).toBeCloseTo(0.1);
		expect(result[1]).toBeCloseTo(0.2);
		expect(result[2]).toBeCloseTo(0.5);
		expect(result[3]).toBeCloseTo(0.3);
	});

	it("pads remaining slots with zeros", () => {
		const rects: NormalizedRect[] = [{ x: 0.5, y: 0.5, w: 0.5, h: 0.5 }];
		const result = rectsToFloat32(rects, 4);

		// Slots 1-3 should be zeroed
		for (let i = 4; i < 16; i++) {
			expect(result[i]).toBe(0);
		}
	});

	it("handles multiple rects", () => {
		const rects: NormalizedRect[] = [
			{ x: 0, y: 0, w: 1, h: 0.4 },
			{ x: 0.2, y: 0.5, w: 0.6, h: 0.4 },
		];
		const result = rectsToFloat32(rects, 4);

		expect(result[0]).toBeCloseTo(0);
		expect(result[1]).toBeCloseTo(0);
		expect(result[2]).toBeCloseTo(1);
		expect(result[3]).toBeCloseTo(0.4);

		expect(result[4]).toBeCloseTo(0.2);
		expect(result[5]).toBeCloseTo(0.5);
		expect(result[6]).toBeCloseTo(0.6);
		expect(result[7]).toBeCloseTo(0.4);
	});

	it("clamps to maxCount", () => {
		const rects: NormalizedRect[] = Array.from({ length: 10 }, (_, i) => ({
			x: i * 0.1,
			y: 0,
			w: 0.1,
			h: 1,
		}));
		const result = rectsToFloat32(rects, 3);

		expect(result.length).toBe(12); // 3 × 4
		// Only first 3 rects should be written
		expect(result[8]).toBeCloseTo(0.2); // rect index 2
		expect(result[9]).toBeCloseTo(0);
	});

	it("returns all zeros for empty input", () => {
		const result = rectsToFloat32([], 4);
		expect(result.length).toBe(16);
		for (let i = 0; i < 16; i++) {
			expect(result[i]).toBe(0);
		}
	});
});
