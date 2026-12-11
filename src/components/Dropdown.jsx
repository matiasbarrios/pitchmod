import { useEffect, useRef, useState } from 'react';
import '../styles/Dropdown.css';


// A select drawn by the page instead of the system. The system pickers open
// outside the page, so they don't turn with it when the iPhone is upside down
// (the "flipped" class); this list lives in the page and turns with it.
//
// options: [{ value, label }]. Values are compared with ===.
const Dropdown = ({ value, options, onChange, label }) => {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const listRef = useRef(null);
    const [thumb, setThumb] = useState(null);
    const selected = options.find(o => o.value === value);

    // A touch anywhere else closes it.
    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!rootRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    // The system scrollbars of Android and iOS only show while scrolling, so a
    // long list looks like it ends where it is cut. A thin bar of its own
    // stays visible: its height is the visible share of the list, its position
    // the scroll. null = the list fits, no bar.
    const measureThumb = () => {
        const { scrollTop, scrollHeight, clientHeight } = listRef.current;
        if (scrollHeight <= clientHeight) {
            setThumb(null);
            return;
        }
        setThumb({
            top: (scrollTop / scrollHeight) * 100,
            height: (clientHeight / scrollHeight) * 100,
        });
    };

    // When it opens, the chosen option is in view, and the list too if it
    // falls below the end of the dialog.
    useEffect(() => {
        if (!open) return;
        const list = listRef.current;
        const current = list.querySelector('[aria-selected="true"]');
        if (current) list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2;
        list.scrollIntoView({ block: 'nearest' });
        measureThumb();
    }, [open]);

    const choose = (option) => {
        setOpen(false);
        if (option.value !== value) onChange(option.value);
    };

    return (
        <div ref={rootRef} className='dropdown'>
            <button
                type='button'
                className='dropdown-button'
                aria-haspopup='listbox'
                aria-expanded={open}
                aria-label={label}
                onClick={() => setOpen(o => !o)}
            >
                <span className='dropdown-value'>{selected?.label ?? ''}</span>
                <span className='dropdown-chevron' aria-hidden='true' />
            </button>
            {open && (
                <div className='dropdown-list'>
                    <ul
                        ref={listRef}
                        className='dropdown-options'
                        role='listbox'
                        aria-label={label}
                        onScroll={measureThumb}
                    >
                        {options.map(o => (
                            <li
                                key={String(o.value)}
                                role='option'
                                aria-selected={o.value === value}
                                className='dropdown-option'
                                onClick={() => choose(o)}
                            >
                                {o.label}
                            </li>
                        ))}
                    </ul>
                    {thumb && (
                        <div className='dropdown-scrollbar' aria-hidden='true'>
                            <div
                                className='dropdown-scrollbar-thumb'
                                style={{ top: `${thumb.top}%`, height: `${thumb.height}%` }}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


export default Dropdown;
