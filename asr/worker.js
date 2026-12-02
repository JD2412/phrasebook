// Runs the lyrics engine off the main thread when the browser allows module workers.
import { run, prepare, prepareMT, translate } from "./engine.js";
onmessage = async (e) => {
  const { id, audio, language, prep, mt, texts } = e.data;
  try {
    if (mt === "prep") { await prepareMT((m) => postMessage(m)); postMessage({ type: "done", id, ready: true }); return; }
    if (mt === "tr") { const out = await translate(texts, (m) => postMessage(m)); postMessage({ type: "done", id, out }); return; }
    if (prep) { await prepare((m) => postMessage(m)); postMessage({ type: "done", id, ready: true }); return; }
    const r = await run(audio, language, (m) => postMessage(m));
    postMessage({ type: "done", id, ...r });
  } catch (err) {
    postMessage({ type: "error", id, msg: String((err && err.message) || err) });
  }
};
