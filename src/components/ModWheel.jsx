import { useRef } from 'react';
import notchUrl from '../assets/mod-wheel-notch.png';
import wheelUrl from '../assets/mod-wheel.png';
import '../styles/ModWheel.css';


const MAX = 127;

// Geometría en píxeles de mod-wheel.png (131×724) y de la muesca (80×70).
const IMAGE = { w: 131, h: 724 };
const NOTCH = { w: 80, h: 70 };
// Posición y alto de la muesca medidos en los 5 frames de referencia, de
// abajo (0) a arriba (127). No sube en línea recta ni a velocidad pareja: en
// el medio se corre un poco a la izquierda y avanza más rápido, y cerca de los
// extremos se achata. Entre frames se interpola con una curva suave.
const KEYFRAMES = [
    { x: 55, y: 613, scale: 0.4 },
    { x: 54, y: 519, scale: 0.92 },
    { x: 52, y: 363, scale: 1 },
    { x: 53, y: 180, scale: 0.62 },
    { x: 55, y: 91, scale: 0.3 },
];


// Catmull-Rom: pasa por cada keyframe sin quiebres entre tramos.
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


// Rueda de modulación: se arrastra arriba y abajo y queda donde se la deja.
// Toda la altura de la rueda en pantalla recorre de 0 a 127. Es controlada
// (value viene de afuera) para poder seguir la perilla del Nord.
const ModWheel = ({ value, onChange, label }) => {
    const ref = useRef(null);
    const drag = useRef(null);

    const onPointerDown = (e) => {
        if (drag.current) return;
        e.preventDefault();
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Sin captura igual funciona mientras el dedo siga encima.
        }
        drag.current = { pointerId: e.pointerId, startY: e.clientY, startValue: value };
    };

    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.pointerId) return;
        const height = ref.current.getBoundingClientRect().height;
        const next = d.startValue + ((d.startY - e.clientY) / height) * MAX;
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
