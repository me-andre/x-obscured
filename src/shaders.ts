export const VERTEX_SHADER = /* glsl */ `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const MAX_RECTS = 32;

export const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_density;
uniform float u_speed;
uniform vec4 u_rects[${MAX_RECTS}];
uniform int u_rectCount;
uniform vec3 u_color;

// --- Hash (cheap pseudo-random from cell coordinate) ---

float hash(vec2 p) {
  float h = dot(p, vec2(127.1, 311.7));
  return fract(sin(h) * 43758.5453123);
}

vec2 hash2(vec2 p) {
  return vec2(
    hash(p),
    hash(p + vec2(47.3, 113.5))
  );
}

// --- Rect checks ---

// Point-in-rects test for dot centers (no rounding — binary spawn decision)
bool insideRects(vec2 uv) {
  for (int i = 0; i < ${MAX_RECTS}; i++) {
    if (i >= u_rectCount) break;
    vec4 r = u_rects[i];
    if (uv.x >= r.x && uv.x <= r.x + r.z &&
        uv.y >= r.y && uv.y <= r.y + r.w) {
      return true;
    }
  }
  return false;
}

// Pixel-to-UV conversion (flips Y to match DOM coords)
vec2 pxToUV(vec2 px) {
  vec2 uv = px / u_resolution;
  uv.y = 1.0 - uv.y;
  return uv;
}

// --- Particle layer ---
// Each dot only spawns if its center falls inside a rect.
// Dots render fully even if they extend past the boundary — no clipping.

float particleLayer(vec2 px, float cellSize, float t, float seed) {
  vec2 cell = floor(px / cellSize);
  vec2 local = fract(px / cellSize);

  float accum = 0.0;

  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 neighbor = cell + vec2(float(dx), float(dy));
      vec2 rnd = hash2(neighbor + seed);

      vec2 dotPos = rnd;

      // Dot center in pixel space → UV, check against rects
      vec2 dotCenterPx = (neighbor + dotPos) * cellSize;
      if (!insideRects(pxToUV(dotCenterPx))) continue;

      float phase = hash(neighbor * 0.731 + seed) * 6.2832;
      float rate = 1.8 + hash(neighbor * 1.137 + seed) * 2.4;

      float pulse = sin(t * rate + phase) * 0.5 + 0.5;
      pulse = pulse * pulse;

      vec2 diff = local - dotPos - vec2(float(dx), float(dy));
      float dist = length(diff);

      float radius = 0.42 + hash(neighbor + seed + 33.3) * 0.15;
      float dot = smoothstep(radius, radius * 0.15, dist);

      accum += dot * pulse;
    }
  }

  return clamp(accum, 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.y = 1.0 - uv.y;

  float t = u_time * u_speed;

  float cellSize = 6.0 / u_density;

  float p1 = particleLayer(gl_FragCoord.xy, cellSize, t, 0.0);
  float p2 = particleLayer(gl_FragCoord.xy, cellSize * 1.7, t * 0.8, 100.0);
  float p3 = particleLayer(gl_FragCoord.xy, cellSize * 0.6, t * 1.3, 200.0);

  float brightness = clamp(p1 * 0.6 + p2 * 0.4 + p3 * 0.3, 0.0, 1.0);

  if (brightness < 0.001) discard;

  vec3 color = u_color * brightness;
  gl_FragColor = vec4(color, brightness);
}
`;
