import { useEffect, useRef } from 'react';
import { dragSign } from '../helpers/flip.js';
import { createPitchRenderer } from '../helpers/pitchRenderer.js';
import '../styles/PitchBender.css';


// Measurements in stage units. The stage is drawn in these units and then
// scaled to the available width.
const STAGE_W = 260;
const STAGE_H = 130;
const ANGLE_DEG = -15;
const SLOT_W = 157;
const SLOT_H = 56;
// Maximum travel of the wood from the center, along the slot's axis.
// The finger's feel is measured against it.
const TRAVEL = 54;
// How far the wood is drawn sliding each way: the short slot leaves it a
// little less than its free space, which is (SLOT_W - 100) / 2, 100 being
// the length of the block in pitchRenderer.js.
const DRAWN_TRAVEL = 25;
// Spring time constant on release, in milliseconds.
const SPRING_TAU_MS = 22;
// Spring resistance when pulled away from the center: it grows towards the
// stop, like a real spring. Near the center the wood follows the finger one
// to one; at the stop it moves only EDGE_FOLLOW of what the finger moves.
// To reach the stop the finger travels FINGER_REACH times the wood's travel.
// A harder stop: lower EDGE_FOLLOW and, above all, higher FINGER_REACH, since
// the finger's extra travel is what is felt. Above about 3 the curve starts
// to turn back near the stop.
const FINGER_REACH = 2.5;
const EDGE_FOLLOW = 0.05;

const AXIS = {
    x: Math.cos(ANGLE_DEG * Math.PI / 180),
    y: Math.sin(ANGLE_DEG * Math.PI / 180),
};


// From finger travel to wood position, and back. With x the finger's share
// of its travel, the wood's share is a cubic whose slope is 1 (in finger
// units) at the center and EDGE_FOLLOW at the stop, and that ends at 1.
const FINGER_TRAVEL = FINGER_REACH * TRAVEL;
const C1 = FINGER_REACH;
const C3 = FINGER_REACH * EDGE_FOLLOW - 2 + C1;
const C2 = 1 - C1 - C3;
const curve = x => x * (C1 + x * (C2 + x * C3));

const woodFromFinger = (finger) => {
    const x = Math.min(1, Math.abs(finger) / FINGER_TRAVEL);
    return Math.sign(finger) * TRAVEL * curve(x);
};

// The curve always rises, so halving the interval finds its inverse.
const fingerFromWood = (wood) => {
    const target = Math.min(1, Math.abs(wood) / TRAVEL);
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (curve(mid) < target) lo = mid;
        else hi = mid;
    }
    return Math.sign(wood) * FINGER_TRAVEL * (lo + hi) / 2;
};


const PitchBender = ({ onChange }) => {
    const rootRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const canvasRef = useRef(null);
    const renderer = useRef(null);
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

    // The wood is drawn with WebGL over the slot. If the system takes the GPU
    // context away (it can, with the app in the background), it is set up
    // again when the context comes back.
    useEffect(() => {
        const canvas = canvasRef.current;
        const redraw = () => renderer.current?.draw(state.current.pos / TRAVEL);
        const start = () => {
            renderer.current = createPitchRenderer(canvas, {
                w: STAGE_W, h: STAGE_H, slotW: SLOT_W, slotH: SLOT_H, angleDeg: ANGLE_DEG, travel: DRAWN_TRAVEL,
            });
            redraw();
        };
        const lost = (e) => {
            e.preventDefault();
            renderer.current = null;
        };
        start();
        const resize = new ResizeObserver(redraw);
        resize.observe(canvas);
        canvas.addEventListener('webglcontextlost', lost);
        canvas.addEventListener('webglcontextrestored', start);
        return () => {
            resize.disconnect();
            canvas.removeEventListener('webglcontextlost', lost);
            canvas.removeEventListener('webglcontextrestored', start);
            renderer.current?.dispose();
            renderer.current = null;
        };
    }, []);

    const setPosition = (pos) => {
        const s = state.current;
        if (pos === s.pos) return;
        s.pos = pos;
        renderer.current?.draw(pos / TRAVEL);
        onChangeRef.current?.(pos / TRAVEL);
    };

    const springBack = () => {
        const s = state.current;
        let last = performance.now();
        const step = (t) => {
            // The first frame's time can be earlier than the release: a
            // negative step would push the wood out instead of back.
            const dt = Math.max(0, t - last);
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
            </div>
            <canvas ref={canvasRef} className='pitch-bender-canvas' />
        </div>
    );
};


export default PitchBender;
