import type { NormalizedRect } from "./geometry";
import { extractNormalizedRects } from "./geometry";
import { Renderer } from "./renderer";

const STYLES = `
:host {
  display: inline;
  position: relative;
}

:host([revealed]) .content {
  color: inherit;
}

:host([revealed]) canvas {
  display: none;
}

.content {
  color: transparent;
}

canvas {
  position: absolute;
  pointer-events: none;
}

.expand-probe {
  display: block;
  position: absolute;
  visibility: hidden;
  pointer-events: none;
  height: 0;
}
`;

function parseColor(raw: string): [number, number, number] {
	const ctx = document.createElement("canvas").getContext("2d");
	if (!ctx) {
		return [0.53, 0.53, 0.53]; // fallback gray
	}
	ctx.fillStyle = raw;
	const hex = ctx.fillStyle; // always returns #rrggbb
	return [
		Number.parseInt(hex.slice(1, 3), 16) / 255,
		Number.parseInt(hex.slice(3, 5), 16) / 255,
		Number.parseInt(hex.slice(5, 7), 16) / 255,
	];
}

function getInheritedColor(el: Element): string {
	return getComputedStyle(el).color || "#888888";
}

export class XObscured extends HTMLElement {
	static observedAttributes = ["revealed", "density", "speed", "color", "expand"];
	static MEASURE_INTERVAL_MS = 2000;

	private canvas!: HTMLCanvasElement;
	private contentEl!: HTMLSpanElement;
	private expandProbe!: HTMLDivElement;
	private renderer: Renderer | null = null;
	private rafId = 0;
	private startTime = 0;
	private lastMeasureTime = 0;
	private resizeObserver: ResizeObserver | null = null;
	private mutationObserver: MutationObserver | null = null;
	private intersectionObserver: IntersectionObserver | null = null;
	private isVisible = true;

	// Attribute-driven values
	private density = 1;
	private speed = 1;
	private color: [number, number, number] | null = null;
	private expandCss = ".25em";

	// Measured from DOM
	private cachedRects: NormalizedRect[] = [];
	private cachedResolution: [number, number] = [0, 0];
	private cachedColor: [number, number, number] = [0.53, 0.53, 0.53];
	private cachedCornerRadius = 0;

	connectedCallback(): void {
		if (!this.shadowRoot) {
			const shadow = this.attachShadow({ mode: "open" });

			const style = document.createElement("style");
			style.textContent = STYLES;
			shadow.appendChild(style);

			this.contentEl = document.createElement("span");
			this.contentEl.className = "content";
			this.contentEl.appendChild(document.createElement("slot"));
			shadow.appendChild(this.contentEl);

			this.canvas = document.createElement("canvas");
			shadow.appendChild(this.canvas);

			this.expandProbe = document.createElement("div");
			this.expandProbe.className = "expand-probe";
			shadow.appendChild(this.expandProbe);
		}

		this.readAttributes();
		this.startTime = performance.now() / 1000;

		try {
			this.renderer = new Renderer(this.canvas);
		} catch {
			// WebGL unavailable — content stays hidden but at least it's in the DOM
			return;
		}

		this.resizeObserver = new ResizeObserver(() => this.measure());
		if (this.parentElement) {
			this.resizeObserver.observe(this.parentElement);
		}

		this.mutationObserver = new MutationObserver(() => this.measure());
		this.mutationObserver.observe(this, {
			childList: true,
			characterData: true,
			subtree: true,
		});

		this.intersectionObserver = new IntersectionObserver(
			([entry]) => {
				this.isVisible = entry.isIntersecting;
				if (this.isVisible && !this.isRevealed()) {
					this.measure();
					this.loop();
				}
			},
			{ threshold: 0 },
		);
		this.intersectionObserver.observe(this);

		document.fonts.ready.then(() => this.measure());

		this.measure();
		if (!this.isRevealed()) {
			this.loop();
		}
	}

	disconnectedCallback(): void {
		cancelAnimationFrame(this.rafId);
		this.resizeObserver?.disconnect();
		this.mutationObserver?.disconnect();
		this.intersectionObserver?.disconnect();
		this.renderer?.destroy();
		this.renderer = null;
	}

	attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
		this.readAttributes();
		if (!this.isConnected) {
			return;
		}
		if (name === "revealed" && oldValue !== newValue) {
			if (this.isRevealed()) {
				this.handleReveal();
			} else {
				this.handleObscure();
			}
		}
		this.measure();
	}

	/** Reveal the spoiler text. */
	reveal(): void {
		this.setAttribute("revealed", "revealed");
	}

	/** Re-obscure the text. */
	obscure(): void {
		this.removeAttribute("revealed");
	}

	/** Toggle between revealed/obscured. */
	toggle(): void {
		this.isRevealed() ? this.obscure() : this.reveal();
	}

	private isRevealed(): boolean {
		return this.hasAttribute("revealed");
	}

	private handleReveal(): void {
		cancelAnimationFrame(this.rafId);
		this.dispatchEvent(new CustomEvent("reveal", { bubbles: true }));
	}

	private handleObscure(): void {
		this.startTime = performance.now() / 1000;
		this.loop();
		this.dispatchEvent(new CustomEvent("obscure", { bubbles: true }));
	}

	// --- Private ---

	private readAttributes(): void {
		const densityAttr = this.getAttribute("density");
		if (densityAttr != null) {
			this.density = Math.max(0.1, Number.parseFloat(densityAttr) || 1);
		}

		const speedAttr = this.getAttribute("speed");
		if (speedAttr != null) {
			this.speed = Math.max(0.1, Number.parseFloat(speedAttr) || 1);
		}

		const colorAttr = this.getAttribute("color");
		this.color = colorAttr ? parseColor(colorAttr) : null;

		const expandAttr = this.getAttribute("expand");
		if (expandAttr != null) {
			this.expandCss = expandAttr;
		}
	}

	private measure(): void {
		// Resolve expand from any CSS unit to pixels via a hidden probe element.
		this.expandProbe.style.width = this.expandCss;
		const expand = this.expandProbe.getBoundingClientRect().width;
		const { rects, bounds } = extractNormalizedRects(this, expand);

		if (bounds.width === 0 || bounds.height === 0) {
			return;
		}

		// For inline elements that wrap, the CSS containing block spans from the
		// first inline box's left to the last inline box's right — which is narrower
		// than the full bounding rect when text starts/ends mid-line. A negative left
		// offset expands the canvas to cover the true union of all line fragments.
		const clientRects = this.getClientRects();
		let leftOffset = -expand;
		if (clientRects.length > 1) {
			leftOffset += bounds.left - clientRects[0].left;
		}
		this.canvas.style.left = `${leftOffset}px`;
		this.canvas.style.top = `${-expand}px`;

		const canvasW = bounds.width + expand * 2;
		const canvasH = bounds.height + expand * 2;
		this.canvas.style.width = `${canvasW}px`;
		this.canvas.style.height = `${canvasH}px`;

		const dpr = window.devicePixelRatio || 1;
		const pxW = Math.round(canvasW * dpr);
		const pxH = Math.round(canvasH * dpr);
		if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
			this.canvas.width = pxW;
			this.canvas.height = pxH;
		}

		this.cachedRects = rects;
		this.cachedResolution = [this.canvas.width, this.canvas.height];
		this.cachedColor = this.color ?? parseColor(getInheritedColor(this.parentElement ?? this));
		this.cachedCornerRadius = expand * dpr * 1.5;
		this.lastMeasureTime = performance.now();

		// Render immediately so a canvas resize (which clears the pixel buffer)
		// doesn't produce a blank frame before the next rAF tick.
		this.render();
	}

	private render(): void {
		if (!this.renderer || this.isRevealed()) {
			return;
		}
		this.renderer.render({
			resolution: this.cachedResolution,
			time: performance.now() / 1000 - this.startTime,
			density: this.density,
			speed: this.speed,
			rects: this.cachedRects,
			color: this.cachedColor,
			cornerRadius: this.cachedCornerRadius,
		});
	}

	private loop = (): void => {
		if (this.isRevealed() || !this.renderer || !this.isVisible) {
			return;
		}

		this.rafId = requestAnimationFrame(this.loop);

		if (performance.now() - this.lastMeasureTime >= XObscured.MEASURE_INTERVAL_MS) {
			this.measure();
		}

		this.render();
	};
}
