import { useRef } from 'react';
import { dragSign } from '../helpers/flip.js';
import notchUrl from '../assets/mod-wheel-notch.png';
import wheelUrl from '../assets/mod-wheel.png';
import '../styles/ModWheel.css';


const MAX = 127;

// Geometry in pixels of mod-wheel.png (131×724) and the notch (80×70).
const IMAGE = { w: 131, h: 724 };
const NOTCH = { w: 80, h: 70 };
// Notch position and height measured on the 5 reference frames, from bottom
// (0) to top (127). It doesn't rise in a straight line or at an even speed: in
// the middle it shifts a bit to the left and moves faster, and near the ends
// it flattens. Between frames it is interpolated with a smooth curve.
const KEYFRAMES = [
    { x: 55, y: 613, scale: 0.4 },
    { x: 54, y: 519, scale: 0.92 },
    { x: 52, y: 363, scale: 1 },
    { x: 53, y: 180, scale: 0.62 },
    { x: 55, y: 91, scale: 0.3 },
];


// Catmull-Rom: goes through every keyframe with no kinks between segments.
const catmullRom = (
    p0, p1, p2, p3, u
) => 0.5 * (
    2 * p1
    + (p2 - p0) * u
    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u
    + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u
);

const interpolate = (t, key) => {
    const last = KEYFRAMES.length - 1;
    const pos = Math.min(last, Math.max(0, t * last));
    const i = Math.min(last - 1, Math.floor(pos));
    const at = j => KEYFRAMES[Math.min(last, Math.max(0, j))][key];
    return catmullRom(
        at(i - 1), at(i), at(i + 1), at(i + 2), pos - i
    );
};


const percent = (px, total) => `${(px / total) * 100}%`;

const notchStyle = (value) => {
    const t = value / MAX;
    const x = interpolate(t, 'x');
    const y = interpolate(t, 'y');
    const scale = interpolate(t, 'scale');
    return {
        left: percent(x - NOTCH.w / 2, IMAGE.w),
        top: percent(y - NOTCH.h / 2, IMAGE.h),
        width: percent(NOTCH.w, IMAGE.w),
        height: percent(NOTCH.h, IMAGE.h),
        transform: `scaleY(${scale})`,
        opacity: 0.55 + 0.45 * scale,
    };
};


// Modulation wheel: dragged up and down, it stays where it is left. The full
// height of the wheel on screen spans 0 to 127. It is controlled (value comes
// from outside) so it can follow the keyboard's own control.
const ModWheel = ({ value, onChange, label }) => {
    const ref = useRef(null);
    const drag = useRef(null);

    const onPointerDown = (e) => {
        if (drag.current) return;
        e.preventDefault();
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Without capture it still works while the finger stays on it.
        }
        drag.current = { pointerId: e.pointerId, startY: e.clientY, startValue: value, sign: dragSign() };
    };

    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.pointerId) return;
        const height = ref.current.getBoundingClientRect().height;
        const next = d.startValue + (d.sign * (d.startY - e.clientY) / height) * MAX;
        const clamped = Math.round(Math.min(MAX, Math.max(0, next)));
        if (clamped !== value) onChange(clamped);
    };

    const onPointerEnd = (e) => {
        if (drag.current?.pointerId === e.pointerId) drag.current = null;
    };

    return (
        <div
            ref={ref}
            className='mod-wheel'
            role='slider'
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={MAX}
            aria-valuenow={value}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onLostPointerCapture={onPointerEnd}
        >
            <img className='mod-wheel-image' src={wheelUrl} alt='' draggable={false} />
            <img className='mod-wheel-notch' src={notchUrl} alt='' draggable={false} style={notchStyle(value)} />
        </div>
    );
};


export default ModWheel;
