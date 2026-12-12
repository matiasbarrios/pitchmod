// Draws the modulation wheel with WebGL: a metal cylinder seen from the front,
// with a hammered surface and a dent (the notch) that turn with the value,
// under a light that stays still. Nothing is modelled: for each pixel the
// shader works out which point of the cylinder it sees and lights it.
//
// Everything is measured in pixels of mod-wheel.png (131×724), which stays
// underneath: the canvas covers its slot and leaves the red frame around it.

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;

uniform vec2 uRes;
uniform float uNotch;   // angle of the notch, 0 = facing the viewer

const vec2 IMG = vec2(131.0, 724.0);
const vec2 CENTER = vec2(65.0, 362.0);
const vec2 HALF = vec2(57.0, 358.0);   // half size of the slot
const float CORNER = 56.0;
const float RADIUS = 372.0;            // of the wheel, a bit more than the slot
const float GROOVE_WIDTH = 12.0;   // half width, along the rim
const float GROOVE_DEPTH = 3.5;

float slot(vec2 p) {
    vec2 q = abs(p) - HALF + CORNER;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - CORNER;
}

vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

// Distance to the nearest random point: cups, like hammered paint.
float cells(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float d = 8.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 r = g + hash2(i + g) - f;
            d = min(d, dot(r, r));
        }
    }
    return sqrt(d);
}

// Height of the surface at a point of the unrolled cylinder, in pixels.
// The notch: a shallow groove across the whole width of the wheel.
float groove(vec2 m) {
    float d = m.y / GROOVE_WIDTH;
    float b = max(0.0, 1.0 - d * d);
    return b * b;
}

float height(vec2 m) {
    float h = cells(m / 6.5) * 0.9 + cells(m / 2.6 + 17.0) * 0.35;
    return h - GROOVE_DEPTH * groove(m);
}

void main() {
    vec2 p = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y) * IMG;
    vec2 c = p - CENTER;
    float edge = slot(c);
    float alpha = 1.0 - smoothstep(-1.0, 0.5, edge);
    if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }

    // Which point of the wheel this pixel sees. y grows downwards.
    float s = clamp(c.y / RADIUS, -0.999, 0.999);
    float theta = asin(s);
    float ct = cos(theta);
    // The wheel is rounded at its sides, like a tyre.
    float a = clamp(c.x / HALF.x, -1.0, 1.0);
    float side = sign(a) * pow(abs(a), 2.6) * 1.25;

    vec3 n = normalize(vec3(sin(side), s * cos(side), ct * cos(side)));
    vec3 tv = vec3(0.0, ct, -s);
    vec3 tu = normalize(cross(tv, n));

    // Material coordinates: across, and along the rim from the notch.
    vec2 m = vec2(c.x, (theta - uNotch) * RADIUS);
    float e = 0.6;
    float h0 = height(m);
    float du = (height(m + vec2(e, 0.0)) - h0) / e;
    float dv = (height(m + vec2(0.0, e)) - h0) / e;
    n = normalize(n - 0.55 * (du * tu + dv * tv));

    vec3 view = vec3(0.0, 0.0, 1.0);
    vec3 light = normalize(vec3(-0.25, -0.55, 1.0));
    vec3 fill = normalize(vec3(0.6, 0.4, 0.8));
    vec3 hl = normalize(light + view);
    vec3 r = reflect(-view, n);

    vec3 metal = vec3(0.74, 0.75, 0.77);
    float diffuse = max(dot(n, light), 0.0) * 0.55 + max(dot(n, fill), 0.0) * 0.12;
    float nh = max(dot(n, hl), 0.0);
    float spec = pow(nh, 18.0) * 0.5 + pow(nh, 90.0) * 0.45;

    // What the metal reflects: a light ceiling, a dark room, and the red of
    // the frame when it looks along the slot.
    vec3 env = mix(vec3(0.10), vec3(0.62), smoothstep(0.1, -0.7, r.y));
    env = mix(env, vec3(0.45, 0.05, 0.06), smoothstep(0.55, 0.95, abs(r.y)) * 0.7);

    vec3 col = metal * (0.08 + diffuse) + env * 0.35 * metal + vec3(spec);

    // Inside the groove a bit less light gets in.
    col *= 1.0 - 0.3 * smoothstep(0.0, 0.8, groove(m));

    // Shadow of the slot: towards the rim and where the wheel turns away.
    float rim = smoothstep(-16.0, -1.0, edge);
    col *= 1.0 - 0.85 * rim;
    col *= smoothstep(0.0, 0.45, ct);
    col *= 1.0 - 0.6 * smoothstep(0.55, 1.0, abs(a));

    gl_FragColor = vec4(col * alpha, alpha);
}
`;

// The notch's angle at the bottom (0) and at the top (127), so it travels
// along the same stretch the old picture did.
const NOTCH_BOTTOM = Math.asin((613 - 362) / 372);
const NOTCH_TOP = Math.asin((91 - 362) / 372);


const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
};


// Returns null when there is no WebGL, so the caller keeps the picture.
export const createWheelRenderer = (canvas) => {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return null;

    let program;
    try {
        program = gl.createProgram();
        gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(program));
        }
    } catch (error) {
        console.warn('Mod wheel shader failed, using the picture', error);
        return null;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(
        aPos, 2, gl.FLOAT, false, 0, 0
    );
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uNotch = gl.getUniformLocation(program, 'uNotch');

    // t goes from 0 (bottom) to 1 (top).
    const draw = (t) => {
        const ratio = window.devicePixelRatio || 1;
        const width = Math.round(canvas.clientWidth * ratio);
        const height = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uRes, width, height);
        gl.uniform1f(uNotch, NOTCH_BOTTOM + (NOTCH_TOP - NOTCH_BOTTOM) * t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const dispose = () => {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
    };

    return { draw, dispose, isLost: () => gl.isContextLost() };
};
