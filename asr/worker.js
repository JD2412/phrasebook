// Runs the lyrics engine off the main thread when the browser allows module workers.
import { run, prepare } from "./engine.js";
onmessage = async (e) => {
  const { id, audio, language, prep } = e.data;
  try {
    if (prep) { await prepare((m) => postMessage(m)); postMessage({ type: "done", id, ready: true }); return; }
    const r = await run(audio, language, (m) => postMessage(m));
    postMessage({ type: "done", id, ...r });
  } catch (err) {
    postMessage({ type: "error", id, msg: String((err && err.message) || err) });
  }
};
