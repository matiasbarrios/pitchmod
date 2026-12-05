import { useRef } from 'react';
import maskUrl from '../assets/mod-wheel-mask.png';
import wheelUrl from '../assets/mod-wheel.png';
import '../styles/ModWheel.css';


const MAX = 127;

// Geometría de la rueda en píxeles de su imagen (88×230), medida sobre la parte
// plateada. La rueda no está vertical: baja inclinada hacia la derecha, así que
// las estrías y la línea van perpendiculares a ese eje, no horizontales.
const IMAGE = { w: 88, h: 230 };
const AXIS_SLOPE = 0.2625; // x que avanza el eje por cada píxel de y.
const AXIS_X_AT = { y: 60, x: 27.5 };
const AXIS_ANGLE_DEG = (Math.atan(AXIS_SLOPE) * 180) / Math.PI;
const axisX = y => AXIS_X_AT.x + (y - AXIS_X_AT.y) * AXIS_SLOPE;

// Estrías: período de 7 px sobre el eje, que se corren al girar la rueda.
const RIBS_PERIOD = 7;
const RIBS_PX_PER_STEP = 1.5;
const RIBS_PERIOD_Y = RIBS_PERIOD / Math.cos(Math.atan(AXIS_SLOPE));

// Línea que marca la posición: en 0 abajo y en 127 arriba. La rueda es un
// cilindro visto de frente: la línea se ve más gruesa en el medio y más fina
// cerca de los extremos.
const MARK_BOTTOM_Y = 164;
const MARK_TOP_Y = 34;
const MARK_THICKNESS = 10;
const MARK_THICKNESS_AT_ENDS = 0.6;
// La línea sobresale este porcentaje a cada lado (ver .mod-wheel-mark), para
// cubrir la rueda aunque esté rotada.
const MARK_OVERHANG = 20;


const markStyle = (value) => {
    const t = value / MAX;
    const y = MARK_BOTTOM_Y + (MARK_TOP_Y - MARK_BOTTOM_Y) * t;
    const curve = MARK_THICKNESS_AT_ENDS + (1 - MARK_THICKNESS_AT_ENDS) * Math.sin(Math.PI * t);
    const thickness = MARK_THICKNESS * curve;
    return {
        top: `${((y - thickness / 2) / IMAGE.h) * 100}%`,
        height: `${(thickness / IMAGE.h) * 100}%`,
        // Rota alrededor del eje de la rueda a esa altura.
        transformOrigin: `${(((axisX(y) / IMAGE.w) * 100 + MARK_OVERHANG) / (100 + 2 * MARK_OVERHANG)) * 100}% 50%`,
        transform: `rotate(${-AXIS_ANGLE_DEG}deg)`,
    };
};


const ribsStyle = value => ({
    backgroundImage: `repeating-linear-gradient(${180 - AXIS_ANGLE_DEG}deg,
        rgba(0, 0, 0, 0.28) 0 2px,
        rgba(255, 255, 255, 0.12) 2px 3px,
        transparent 3px ${RIBS_PERIOD}px)`,
    transform: `translateY(${-((value * RIBS_PX_PER_STEP) % RIBS_PERIOD_Y)}px)`,
});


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
            <div
                className='mod-wheel-ribs'
                style={{ maskImage: `url(${maskUrl})`, WebkitMaskImage: `url(${maskUrl})` }}
            >
                <div className='mod-wheel-ribs-pattern' style={ribsStyle(value)} />
            </div>
            <div
                className='mod-wheel-mark-layer'
                style={{ maskImage: `url(${maskUrl})`, WebkitMaskImage: `url(${maskUrl})` }}
            >
                <div className='mod-wheel-mark' style={markStyle(value)} />
            </div>
        </div>
    );
};


export default ModWheel;
