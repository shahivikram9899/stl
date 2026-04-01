const resolvedHost = window.location.hostname || "127.0.0.1";
const isServedOverHttp = window.location.protocol === "http:" || window.location.protocol === "https:";

export const API_BASE_URL = isServedOverHttp ? window.location.origin : `http://${resolvedHost}:5000`;
export const STEP_DELAY_MS = 400;
export const SORT_STEP_DELAY_MS = 180;
export const DIJKSTRA_DELAY_MS = 520;
