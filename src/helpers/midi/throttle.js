// Limita la tasa de envío sin perder el último valor: si llega un valor antes de
// que pase el intervalo, queda pendiente y sale apenas se cumple. Los valores
// intermedios se descartan y los repetidos no se mandan.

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

    // Olvida el último valor enviado, para que el próximo salga aunque sea igual
    // (por ejemplo, al cambiar de dispositivo o de canal).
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
