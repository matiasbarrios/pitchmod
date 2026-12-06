// Limits the send rate without losing the last value: if a value arrives
// before the interval is up, it waits and goes out as soon as it is. Values in
// between are dropped and repeated ones are not sent.

export const createThrottledSender = (send, intervalMs = 5, now = () => performance.now()) => {
    let lastSentAt = -Infinity;
    let lastSent;
    let pending;
    let hasPending = false;
    let timer = null;

    const flush = () => {
        timer = null;
        if (!hasPending) return;
        hasPending = false;
        if (pending === lastSent) return;
        lastSent = pending;
        lastSentAt = now();
        send(pending);
    };

    const push = (value) => {
        pending = value;
        hasPending = true;
        const wait = intervalMs - (now() - lastSentAt);
        if (wait <= 0) {
            if (timer) clearTimeout(timer);
            flush();
        } else if (!timer) {
            timer = setTimeout(flush, wait);
        }
    };

    // Forgets the last value sent, so the next one goes out even if it is the
    // same (for example, after changing device or channel).
    const reset = () => {
        lastSent = undefined;
    };

    const cancel = () => {
        if (timer) clearTimeout(timer);
        timer = null;
        hasPending = false;
    };

    return { push, reset, cancel };
};
