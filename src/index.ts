export type { NormalizedRect } from "./geometry";
export { extractNormalizedRects, fillRectsBuffer, rectsToFloat32 } from "./geometry";
export { XObscured } from "./x-obscured";

import { XObscured } from "./x-obscured";

if (!customElements.get("x-obscured")) {
	customElements.define("x-obscured", XObscured);
}
