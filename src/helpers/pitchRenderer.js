// Draws the pitch stick with WebGL: a wooden block with a hollowed top that
// slides from side to side in its slot, seen from the front and above.
// Nothing is modelled: the shader follows each pixel's ray until it meets
// the block, the slot or the panel (raymarching) and lights what it finds.
// The light stays still while the block slides, so its shadow and the light
// on its hollow move with it.
//
// Distances are in the stage units of PitchBender (260×130). The slot frame
// has x along the slot, y across it (towards the player) and z up out of the
// panel, which is at z = 0.

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;

uniform vec2 uRes;
uniform vec2 uStage;
uniform float uSlotAngle;   // radians, as drawn on screen
uniform vec2 uSlot;         // half size of the slot on screen
uniform float uShift;       // of the block along the slot

const float VIEW = 0.3;     // how much the view leans towards the player
const float DEPTH = 40.0;   // of the slot
const vec3 BLOCK = vec3(50.0, 22.0, 45.0);   // half size
const float BLOCK_Z = -7.0;                  // its center: the top stands 38 above the panel
const float ROUND = 6.0;
const float SCOOP_RADIUS = 120.0;
const float SCOOP_DEPTH = 10.0;  // at the middle of the top

float sdBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

// The point p in the block's own frame, as if it were centered.
vec3 blockFrame(vec3 p) {
    return p - vec3(uShift, 0.0, 0.0);
}

float slotHalfY() { return uSlot.y / cos(VIEW); }

float panel(vec3 p) {
    vec3 hole = vec3(uSlot.x, slotHalfY(), DEPTH);
    return max(p.z, -sdBox(p, hole, 1.5));
}

// Like max(), but rounding the edge where the two shapes meet.
float smoothMax(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return max(a, b) + h * h * k * 0.25;
}

float block(vec3 p) {
    vec3 q = blockFrame(p) - vec3(0.0, 0.0, BLOCK_Z);
    float d = sdBox(q, BLOCK, ROUND);
    // The top is carved by a big cylinder across the block: it sinks in the
    // middle and rises towards both ends, where the thumb pushes.
    vec2 axis = vec2(0.0, BLOCK.z + SCOOP_RADIUS - SCOOP_DEPTH);
    float scoop = SCOOP_RADIUS - length(q.xz - axis);
    return smoothMax(d, scoop, 4.0);
}

vec2 scene(vec3 p) {
    float a = panel(p);
    float b = block(p);
    return a < b ? vec2(a, 0.0) : vec2(b, 1.0);
}

vec3 normalAt(vec3 p) {
    const vec2 k = vec2(1.0, -1.0);
    const float e = 0.05;
    return normalize(
        k.xyy * scene(p + k.xyy * e).x
        + k.yyx * scene(p + k.yyx * e).x
        + k.yxy * scene(p + k.yxy * e).x
        + k.xxx * scene(p + k.xxx * e).x
    );
}

float softShadow(vec3 p, vec3 l) {
    float res = 1.0;
    float t = 0.4;
    for (int i = 0; i < 40; i++) {
        float h = scene(p + l * t).x;
        res = min(res, 10.0 * h / t);
        t += clamp(h, 0.5, 8.0);
        if (res < 0.01 || t > 140.0) break;
    }
    return clamp(res, 0.0, 1.0);
}

float occlusion(vec3 p, vec3 n) {
    float o = 0.0;
    float w = 1.0;
    for (int i = 1; i <= 5; i++) {
        float h = 2.5 * float(i);
        o += w * (h - scene(p + n * h).x);
        w *= 0.6;
    }
    return clamp(1.0 - o * 0.06, 0.0, 1.0);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
    );
}

// Natural varnished wood, amber and even, with fine grain lines in long
// arcs. The colors come from a sample of the original's finish.
vec3 wood(vec3 q) {
    // The rings' center lies far below the block: on the top they follow
    // its hollow in long arcs; on the ends they curve.
    vec2 ring = q.yz - vec2(-60.0, -320.0);
    float warp = noise(q.xz * vec2(0.012, 0.04)) * 2.0 + noise(q.xy * vec2(0.03, 0.2)) * 0.5;
    float r = length(ring) + warp;
    float grain = smoothstep(0.45, 1.0, 0.5 + 0.5 * sin(r * 3.2));
    float fiber = noise(vec2(q.x * 0.04, r * 5.0));
    float blotch = noise(q.xz * 0.03 + q.y * 0.02);
    vec3 light = vec3(0.88, 0.64, 0.30);
    vec3 dark = vec3(0.79, 0.53, 0.18);
    vec3 col = mix(light, dark, grain * 0.7 + blotch * 0.3);
    return col * (0.95 + 0.08 * fiber);
}

void main() {
    // Pixel in stage units, then in the slot's frame.
    vec2 px = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y) * uStage;
    vec2 c = px - uStage * 0.5;
    float ca = cos(-uSlotAngle);
    float sa = sin(-uSlotAngle);
    vec2 s = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca);

    // Parallel rays, leaning towards the player.
    vec3 f = vec3(0.0, -sin(VIEW), -cos(VIEW));
    vec3 onScreen = vec3(s.x, s.y * cos(VIEW), -s.y * sin(VIEW));
    vec3 ro = onScreen - f * 120.0;

    float t = 0.0;
    vec2 hit = vec2(1.0, -1.0);
    for (int i = 0; i < 96; i++) {
        hit = scene(ro + f * t);
        if (hit.x < 0.03) break;
        t += hit.x;
        if (t > 300.0) break;
    }
    if (hit.x >= 0.03) { gl_FragColor = vec4(0.0); return; }

    vec3 p = ro + f * t;
    vec3 n = normalAt(p);
    // Light from above and a little to the left. It barely leans away from
    // the player, so the block's shadow falls along the slot, inside it,
    // and not onto the panel past the slot's far edge.
    vec3 l = normalize(vec3(-0.3, 0.08, 1.0));

    // On the panel only the block's shadow is drawn; the page is the panel.
    bool onPanel = hit.y < 0.5 && p.z > -0.5;
    if (onPanel) {
        float shade = 1.0 - softShadow(p + n * 0.2, l);
        gl_FragColor = vec4(0.0, 0.0, 0.0, shade * 0.5);
        return;
    }

    float sh = softShadow(p + n * 0.2, l);
    float ao = occlusion(p, n);
    float diffuse = max(dot(n, l), 0.0);
    vec3 col;
    if (hit.y > 0.5) {
        vec3 q = blockFrame(p);
        vec3 albedo = wood(q);
        vec3 h = normalize(l - f);
        float spec = pow(max(dot(n, h), 0.0), 40.0) * 0.18 * sh;
        col = albedo * (0.18 * ao + 0.9 * diffuse * sh) + vec3(spec);
        // Deeper in the slot, less light.
        col *= mix(0.15, 1.0, smoothstep(-DEPTH, 0.0, p.z));
    } else {
        // Walls and floor of the slot: almost black.
        vec3 dark = vec3(0.03, 0.022, 0.02);
        col = dark * (0.4 + 0.6 * diffuse * sh) * ao;
    }
    gl_FragColor = vec4(col, 1.0);
}
`;


const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
};


// Returns null when there is no WebGL: then only the empty slot shows.
// stage: { w, h, slotW, slotH, angleDeg, travel }.
export const createPitchRenderer = (canvas, stage) => {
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
        console.warn('Pitch stick shader failed', error);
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
    const at = name => gl.getUniformLocation(program, name);
    const uRes = at('uRes');
    gl.uniform2f(at('uStage'), stage.w, stage.h);
    gl.uniform1f(at('uSlotAngle'), stage.angleDeg * Math.PI / 180);
    gl.uniform2f(at('uSlot'), stage.slotW / 2, stage.slotH / 2);
    const uShift = at('uShift');

    // t goes from -1 (left) to 1 (right).
    const draw = (t) => {
        // Above 2 the extra pixels cost a lot and are not seen.
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(canvas.clientWidth * ratio);
        const height = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uRes, width, height);
        gl.uniform1f(uShift, t * stage.travel);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const dispose = () => {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
    };

    return { draw, dispose };
};
