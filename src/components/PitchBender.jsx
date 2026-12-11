import { useEffect, useRef } from 'react';
import { dragSign } from '../helpers/flip.js';
import woodUrl from '../assets/pitch-wood.png';
import '../styles/PitchBender.css';


// Measurements in stage units. The stage is drawn in these units and then
// scaled to the available width.
const STAGE_W = 260;
const STAGE_H = 130;
const ANGLE_DEG = -15;
const SLOT_W = 214;
const SLOT_H = 56;
const WOOD_W = 117;
const WOOD_H = 71;
// Center of the wood relative to the center of the slot.
const WOOD_OFFSET = { x: -0.5, y: -4.5 };
// Maximum travel of the wood from the center, along the slot's axis.
const TRAVEL = 54;
// Spring time constant on release, in milliseconds.
const SPRING_TAU_MS = 22;
// Spring resistance when pulled away from the center: near the center the
// wood follows the finger, and the farther out, the more it lags behind. With
// 0.25 the finger has to travel a third more to reach the stop. 0 = none.
const RESISTANCE = 0.25;

const AXIS = {
    x: Math.cos(ANGLE_DEG * Math.PI / 180),
    y: Math.sin(ANGLE_DEG * Math.PI / 180),
};


// From finger travel to wood position, and back.
const woodFromFinger = finger => finger / (1 + (RESISTANCE * Math.abs(finger)) / TRAVEL);
const fingerFromWood = wood => wood / (1 - (RESISTANCE * Math.abs(wood)) / TRAVEL);
const FINGER_TRAVEL = fingerFromWood(TRAVEL);


const PitchBender = ({ onChange }) => {
    const rootRef = useRef(null);
    const woodRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const state = useRef({ pointerId: null, sign: 1, startX: 0, startY: 0, startFinger: 0, pos: 0, raf: null });

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    // The stage is STAGE_W units wide: it is scaled to the container's real width.
    useEffect(() => {
        const root = rootRef.current;
        const observer = new ResizeObserver(([entry]) => {
            root.style.setProperty('--scale', entry.contentRect.width / STAGE_W);
        });
        observer.observe(root);
        return () => observer.disconnect();
    }, []);

    useEffect(() => () => cancelAnimationFrame(state.current.raf), []);

    const setPosition = (pos) => {
        const s = state.current;
        if (pos === s.pos) return;
        s.pos = pos;
        woodRef.current.style.transform = `translate(${pos * AXIS.x}px, ${pos * AXIS.y}px)`;
        onChangeRef.current?.(pos / TRAVEL);
    };

    const springBack = () => {
        const s = state.current;
        let last = performance.now();
        const step = (t) => {
            const dt = t - last;
            last = t;
            const next = s.pos * Math.exp(-dt / SPRING_TAU_MS);
            if (Math.abs(next) < 0.4) {
                s.raf = null;
                setPosition(0);
                return;
            }
            setPosition(next);
            s.raf = requestAnimationFrame(step);
        };
        s.raf = requestAnimationFrame(step);
    };

    const onPointerDown = (e) => {
        const s = state.current;
        if (s.pointerId !== null) return;
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Without capture the control still works while the finger stays on it.
        }
        cancelAnimationFrame(s.raf);
        s.raf = null;
        s.pointerId = e.pointerId;
        s.startX = e.clientX;
        s.startY = e.clientY;
        s.sign = dragSign();
        // If grabbed while springing back, it continues from where it is.
        s.startFinger = fingerFromWood(s.pos);
    };

    const onPointerMove = (e) => {
        const s = state.current;
        if (e.pointerId !== s.pointerId) return;
        const scale = s.sign * rootRef.current.getBoundingClientRect().width / STAGE_W;
        const dx = (e.clientX - s.startX) / scale;
        const dy = (e.clientY - s.startY) / scale;
        const along = dx * AXIS.x + dy * AXIS.y;
        const finger = Math.min(FINGER_TRAVEL, Math.max(-FINGER_TRAVEL, s.startFinger + along));
        setPosition(woodFromFinger(finger));
    };

    const onPointerEnd = (e) => {
        const s = state.current;
        if (e.pointerId !== s.pointerId) return;
        s.pointerId = null;
        springBack();
    };

    const slotCenter = { x: STAGE_W / 2, y: STAGE_H / 2 };

    return (
        <div
            ref={rootRef}
            className='pitch-bender'
            style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onLostPointerCapture={onPointerEnd}
            role='slider'
            aria-label='Pitch bend'
            aria-valuemin={-1}
            aria-valuemax={1}
        >
            <div className='pitch-bender-stage' style={{ width: STAGE_W, height: STAGE_H }}>
                <div
                    className='pitch-bender-slot'
                    style={{
                        width: SLOT_W,
                        height: SLOT_H,
                        left: slotCenter.x - SLOT_W / 2,
                        top: slotCenter.y - SLOT_H / 2,
                        transform: `rotate(${ANGLE_DEG}deg)`,
                    }}
                />
                <div
                    className='pitch-bender-wood-anchor'
                    style={{
                        left: slotCenter.x + WOOD_OFFSET.x - WOOD_W / 2,
                        top: slotCenter.y + WOOD_OFFSET.y - WOOD_H / 2,
                    }}
                >
                    <img
                        ref={woodRef}
                        className='pitch-bender-wood'
                        src={woodUrl}
                        width={WOOD_W}
                        height={WOOD_H}
                        alt=''
                        draggable={false}
                    />
                </div>
            </div>
        </div>
    );
};


export default PitchBender;
