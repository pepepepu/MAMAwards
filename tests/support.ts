export function setMedia({ reduced = true, pointer = false } = {}) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") ? reduced : pointer,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
