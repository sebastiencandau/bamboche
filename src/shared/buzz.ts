/** Vibre si l'appareil sait le faire (pas l'iPhone). */
export const buzz = (pattern: number | number[]) => { navigator.vibrate?.(pattern); };
