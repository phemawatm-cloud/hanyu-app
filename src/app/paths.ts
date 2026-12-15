// The app may be hosted in a sub-folder of a static host, so every file is addressed relative to the page (DATA-009).
export const asset = (path: string): string => new URL(path, document.baseURI).href;
