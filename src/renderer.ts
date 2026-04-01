import type { NormalizedRect } from "./geometry";
import { fillRectsBuffer } from "./geometry";
import { FRAGMENT_SHADER, MAX_RECTS, VERTEX_SHADER } from "./shaders";

export interface RendererUniforms {
	resolution: [number, number];
	time: number;
	density: number;
	speed: number;
	rects: NormalizedRect[];
	color: [number, number, number];
	cornerRadius: number;
}

interface UniformLocations {
	resolution: WebGLUniformLocation;
	time: WebGLUniformLocation;
	density: WebGLUniformLocation;
	speed: WebGLUniformLocation;
	rects: WebGLUniformLocation;
	rectCount: WebGLUniformLocation;
	color: WebGLUniformLocation;
	cornerRadius: WebGLUniformLocation;
}

export class Renderer {
	private gl: WebGLRenderingContext;
	private program: WebGLProgram;
	private uniforms: UniformLocations;
	private rectBuffer = new Float32Array(MAX_RECTS * 4);

	constructor(canvas: HTMLCanvasElement) {
		const gl = canvas.getContext("webgl", {
			alpha: true,
			premultipliedAlpha: true,
			antialias: false,
			preserveDrawingBuffer: false,
		});

		if (!gl) {
			throw new Error("WebGL not supported");
		}
		this.gl = gl;

		this.program = this.createProgram(VERTEX_SHADER, FRAGMENT_SHADER);
		gl.useProgram(this.program);

		this.uniforms = {
			resolution: this.getUniformLocation("u_resolution"),
			time: this.getUniformLocation("u_time"),
			density: this.getUniformLocation("u_density"),
			speed: this.getUniformLocation("u_speed"),
			rects: this.getUniformLocation("u_rects"),
			rectCount: this.getUniformLocation("u_rectCount"),
			color: this.getUniformLocation("u_color"),
			cornerRadius: this.getUniformLocation("u_cornerRadius"),
		};

		this.setupQuad();
	}

	render(u: RendererUniforms): void {
		const { gl } = this;
		gl.viewport(0, 0, u.resolution[0], u.resolution[1]);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);

		gl.uniform2f(this.uniforms.resolution, u.resolution[0], u.resolution[1]);
		gl.uniform1f(this.uniforms.time, u.time);
		gl.uniform1f(this.uniforms.density, u.density);
		gl.uniform1f(this.uniforms.speed, u.speed);
		gl.uniform3f(this.uniforms.color, u.color[0], u.color[1], u.color[2]);
		gl.uniform1f(this.uniforms.cornerRadius, u.cornerRadius);

		const count = Math.min(u.rects.length, MAX_RECTS);
		gl.uniform1i(this.uniforms.rectCount, count);

		fillRectsBuffer(this.rectBuffer, u.rects, MAX_RECTS);
		gl.uniform4fv(this.uniforms.rects, this.rectBuffer);

		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	destroy(): void {
		const { gl } = this;
		gl.deleteProgram(this.program);
		const ext = gl.getExtension("WEBGL_lose_context");
		ext?.loseContext();
	}

	// --- Private ---

	private getUniformLocation(name: string): WebGLUniformLocation {
		const location = this.gl.getUniformLocation(this.program, name);
		if (!location) {
			throw new Error(`Uniform "${name}" not found`);
		}
		return location;
	}

	private setupQuad(): void {
		const { gl } = this;
		const buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		// Full-screen quad (two triangles as a strip)
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const pos = gl.getAttribLocation(this.program, "a_position");
		gl.enableVertexAttribArray(pos);
		gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
	}

	private createProgram(vsSrc: string, fsSrc: string): WebGLProgram {
		const { gl } = this;
		const vs = this.compileShader(gl.VERTEX_SHADER, vsSrc);
		const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSrc);
		const program = gl.createProgram();
		if (!program) {
			throw new Error("Failed to create WebGL program");
		}
		gl.attachShader(program, vs);
		gl.attachShader(program, fs);
		gl.linkProgram(program);

		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			const info = gl.getProgramInfoLog(program);
			gl.deleteProgram(program);
			throw new Error(`Program link failed: ${info}`);
		}

		gl.deleteShader(vs);
		gl.deleteShader(fs);
		return program;
	}

	private compileShader(type: number, source: string): WebGLShader {
		const { gl } = this;
		const shader = gl.createShader(type);
		if (!shader) {
			throw new Error(`Failed to create shader (type ${type})`);
		}
		gl.shaderSource(shader, source);
		gl.compileShader(shader);

		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			const info = gl.getShaderInfoLog(shader);
			gl.deleteShader(shader);
			throw new Error(`Shader compile failed: ${info}`);
		}

		return shader;
	}
}
