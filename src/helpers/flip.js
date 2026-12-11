// When the page is turned around (iPhone upside down, the "flipped" class set
// by the native side), the screen coordinates of a drag run against what the
// user sees: a drag that looks like going up has a growing clientY. Drags
// multiply their deltas by this.
export const dragSign = () => (document.documentElement.classList.contains('flipped') ? -1 : 1);
