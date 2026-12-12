import { useEffect, useRef } from 'react';
import { dragSign } from '../helpers/flip.js';
import { createWheelRenderer } from '../helpers/wheelRenderer.js';
import wheelUrl from '../assets/mod-wheel.png';
import '../styles/ModWheel.css';


const MAX = 127;

// Modulation wheel: dragged up and down, it stays where it is left. The full
// height of the wheel on screen spans 0 to 127. It is controlled (value comes
// from outside) so it can follow the keyboard's own control.
const ModWheel = ({ value, onChange, label }) => {
    const ref = useRef(null);
    const drag = useRef(null);
    const canvasRef = useRef(null);
    const renderer = useRef(null);
    const valueRef = useRef(value);
    valueRef.current = value;

    // The wheel is drawn with WebGL over the picture of its frame. If the
    // system takes the GPU context away (it can, with the app in the
    // background), it is set up again when the context comes back.
    useEffect(() => {
        const canvas = canvasRef.current;
        const redraw = () => renderer.current?.draw(valueRef.current / MAX);
        const start = () => {
            renderer.current = createWheelRenderer(canvas);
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

    useEffect(() => {
        renderer.current?.draw(value / MAX);
    }, [value]);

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
            <canvas ref={canvasRef} className='mod-wheel-canvas' />
        </div>
    );
};


export default ModWheel;
