import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API, timeout: 180000 });

export const api = {
  // Consolidated one-shot: CEO + 4 specialists in a single LLM call.
  analyze: (founder) => client.post("/analyze", founder).then((r) => r.data),

  // Individual endpoints preserved (source of truth backend)
  ceo: (founder) => client.post("/ceo", founder).then((r) => r.data),
  finance: (founder, task) => client.post("/finance", { founder, task }).then((r) => r.data),
  hiring: (founder, task) => client.post("/hiring", { founder, task }).then((r) => r.data),
  gtm: (founder, task) => client.post("/gtm", { founder, task }).then((r) => r.data),
  legal: (founder, task) => client.post("/legal", { founder, task }).then((r) => r.data),

  boardroom: (payload) => client.post("/boardroom", payload).then((r) => r.data),
  health: (scores) => client.post("/health", scores).then((r) => r.data),
  digitalTwin: (payload) => client.post("/digital-twin", payload).then((r) => r.data),

  poolStatus: () => client.get("/pool/status").then((r) => r.data),
};

const KEY = "senate_session";
const notifySessionChange = () => window.dispatchEvent(new Event("senate_session_change"));
export const session = {
  save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
    notifySessionChange();
  },
  load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); }
    catch { return null; }
  },
  clear() {
    localStorage.removeItem(KEY);
    notifySessionChange();
  },
};
