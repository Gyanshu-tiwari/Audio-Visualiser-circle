
const host = window?.location?.hostname || "localhost";
const port = 8080; // backend WebSocket port (change if backend runs on a different port)
export const socket = new WebSocket(`ws://${host}:${port}/audio`);
// expose on window for backward compatibility with older code
window.socket = socket;
