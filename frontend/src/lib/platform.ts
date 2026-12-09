/** Mac e iOS usam ⌘ no lugar de Ctrl nos atalhos */
export const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
