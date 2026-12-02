// Lyrics engine for "My songs": Whisper (base) running in this browser. Nothing is sent anywhere.
// Model files ship with the app; after the first run they are kept in IndexedDB so lyrics work offline.
import { pipeline, env } from "./transformers.min.js";

const BASE = new URL("./", import.meta.url).href;
const MODEL = "onnx-community/whisper-tiny"; // tiny: light enough for phones
const DIR = BASE + "models/" + MODEL + "/";
// The two model files are stored as base64 text parts (the host serves text, not raw binaries).
const FILES = { "onnx/encoder_model_quantized.onnx": ["onnx/enc0.txt", "onnx/enc1.txt", "onnx/enc2.txt"], "onnx/decoder_model_merged_quantized.onnx": ["onnx/dec0.txt", "onnx/dec1.txt", "onnx/dec2.txt", "onnx/dec3.txt", "onnx/dec4.txt", "onnx/dec5.txt", "onnx/dec6.txt"] };

let emit = () => {};
let idb = null;
function openDB() {
  return new Promise((ok) => {
    try {
      const r = indexedDB.open("pcModelTiny", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { idb = r.result; ok(idb); };
      r.onerror = () => ok(null);
    } catch (e) { ok(null); }
  });
}
function idbGet(k) { return new Promise((ok) => { if (!idb) return ok(null); try { const q = idb.transaction("f").objectStore("f").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } }); }
function idbPut(k, v) { return new Promise((ok) => { if (!idb) return ok(); try { const t = idb.transaction("f", "readwrite"); t.objectStore("f").put(v, k); t.oncomplete = () => ok(); t.onerror = () => ok(); } catch (e) { ok(); } }); }

let got = 0;
const TOTAL = 54458976 + 2480466 + 282683 + 21596019;
function unb64(t) { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t.trim()); const b = atob(t.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function fetchParts(urls, total = TOTAL) {
  const parts = [];
  for (const u of urls) {
    const r = await fetch(u);
    if (!r.ok) throw new Error("download failed: " + r.status);
    const rd = r.body.getReader(); const chunks = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; emit({ type: "dl", p: Math.min(1, got / total) }); }
    const blob = new Blob(chunks);
    parts.push(u.endsWith(".txt") ? new Blob([unb64(await blob.text())]) : blob);
  }
  return new Blob(parts);
}

// A custom cache: transformers.js asks it for every model file before downloading.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = BASE + "models/";
env.useBrowserCache = false;
env.useCustomCache = true;
env.customCache = {
  async match(key) {
    key = String(key);
    /* other models (the offline translator) are plain files: download once, keep in IndexedDB */
    if (!key.includes(MODEL)) {
      const i = key.indexOf("/models/");
      if (i < 0) return undefined;
      const rel = key.slice(i + 8), saved = await idbGet("mt:" + rel);
      if (saved) return new Response(saved);
      const blob = await fetchParts([key], MT_TOTAL);
      await idbPut("mt:" + rel, blob);
      return new Response(blob);
    }
    const name = Object.keys(FILES).find((f) => key.endsWith(f)) || ["config.json", "generation_config.json", "preprocessor_config.json", "tokenizer.json", "tokenizer_config.json"].find((f) => key.endsWith("/" + f));
    if (!name) return undefined;
    const saved = await idbGet(name);
    if (saved) return new Response(saved);
    const blob = await fetchParts((FILES[name] || [name]).map((p) => DIR + p));
    await idbPut(name, blob);
    return new Response(blob);
  },
  async put() {},
};
env.backends.onnx.wasm.wasmPaths = { wasm: BASE + "ort.wasm", mjs: BASE + "ort.js" };
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;

async function ensureWasm() {
  if (env.backends.onnx.wasm.wasmBinary) return;
  let wb = await idbGet("ort.wasm");
  if (!wb) { wb = await fetchParts([BASE + "ort.wasm"]); await idbPut("ort.wasm", wb); }
  env.backends.onnx.wasm.wasmBinary = await wb.arrayBuffer();
}
let asr = null;
async function load() {
  if (asr) return asr;
  try { indexedDB.deleteDatabase("pcModel"); } catch (e) {} // free the older, bigger model if a phone saved it
  await openDB();
  await ensureWasm();
  emit({ type: "stage", s: "load" });
  asr = await pipeline("automatic-speech-recognition", MODEL, { dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, device: "wasm", session_options: { enableCpuMemArena: false, enableMemPattern: false } });
  return asr;
}

/* download and set up the model ahead of time, so auto lyrics works with no internet later */
export async function prepare(cb) {
  emit = cb || (() => {});
  await load();
  return true;
}
export async function run(audio, language, cb) {
  emit = cb || (() => {});
  const p = await load();
  emit({ type: "stage", s: "listen" });
  const out = await p(audio, { language, task: "transcribe", chunk_length_s: 30, stride_length_s: 5, return_timestamps: true });
  return { text: out.text, chunks: (out.chunks || []).map((c) => ({ t: c.timestamp, x: c.text })) };
}

/* ---------- offline translation: Portuguese / Spanish / French → English (Helsinki-NLP opus-mt-ROMANCE-en) ---------- */
const MT = "Xenova/opus-mt-ROMANCE-en";
const MT_TOTAL = 6120151 + 1361 + 293 + 503 + 60212803 + 52899741;
let mt = null;
async function loadMT() {
  if (mt) return mt;
  await openDB();
  await ensureWasm();
  emit({ type: "stage", s: "load" });
  mt = await pipeline("translation", MT, { dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, device: "wasm", session_options: { enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: "disabled" } });
  await idbPut("mt:ready", 1);
  return mt;
}
export async function prepareMT(cb) { emit = cb || (() => {}); got = 0; await loadMT(); return true; }
export async function translate(texts, cb) {
  emit = cb || (() => {});
  const p = await loadMT(), out = [];
  for (const t of texts) {
    const x = String(t || "").trim();
    if (!x) { out.push(""); continue; }
    const r = await p(x, { max_new_tokens: 80 });
    out.push(((r && r[0] && r[0].translation_text) || "").trim());
    emit({ type: "mtp", i: out.length, n: texts.length });
  }
  return out;
}
