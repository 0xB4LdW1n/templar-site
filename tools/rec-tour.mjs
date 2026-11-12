// Records one chapter of the wallet page's tour as a short looping clip. Made for the features panel (removed on
// 2026-09-25: the live tour now has its own control centre, so no page uses clips today); kept for future use.
// Headless Brave over CDP (no dependencies, Node >= 22), a screencast of the stage while the chapter plays
// once from its first step, then ffmpeg crops the stage (16:10) and writes an H.264 MP4 + a WebP poster (cwebp).
//   npm run build && npm run preview   (or npm run dev)
//   node tools/rec-tour.mjs http://localhost:4321/wallet/ send public/assets/video/wallet/send.it
//   node tools/rec-tour.mjs http://localhost:4321/en/wallet/ send public/assets/video/wallet/send.en
// Chapters: dash send coins keys liquid open sign. Re-record a chapter whenever its scene changes.
// Env: THEME=light (dark), W=1040 (stage width in CSS px; the clip is W x W/1.6), FPS=30, CRF=27, POSTER=0.55 (poster at
// that fraction of the clip), KEEP=1 (keep the frames folder).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
const [url, chapter, out] = process.argv.slice(2);
if (!url || !chapter || !out) { console.error("usage: rec-tour.mjs <wallet url> <chapter> <out prefix>"); process.exit(2); }
const SW = +(process.env.W || 1040), SH = Math.round(SW / 1.6 / 2) * 2, FPS = +(process.env.FPS || 30);
const VW = SW + 160, VH = SH + 240;
const port = 9400 + Math.floor(Math.random() * 400);
const tmp = out + "-frames", prof = out + "-prof";
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const br = spawn(process.env.BROWSER || "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", [
  "--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run",
  "--hide-scrollbars", "--window-size=" + VW + "," + VH, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(); const frames = [];
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const t = l.find(x => x.type === "page"); if (t) return t.webSocketDebuggerUrl;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error("no browser");
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result.value;

// The stage alone, centred, on a flat canvas: no navbar, tabs, captions, player or side arrows. The captions
// leave the layout (display: none), otherwise a two-line step pushes the stage down in the middle of a take.
const CSS = `
  .sc-top, .pl-bar, .sc-real { display: none !important; }
  .nav, .tour-tabs, .pl-side, .sec-head, .sec-num, .rule, .skip { opacity: 0 !important; }
  body { background: var(--bg) !important; background-image: none !important; }
  #tour .chapter.is-active .stage { width: ${SW}px !important; max-width: none !important; }
`;
try {
  ws = new WebSocket(await connect());
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return; }
    if (m.method === "Page.screencastFrame") {
      const { data, metadata, sessionId } = m.params;
      frames.push({ t: metadata.timestamp, data });
      send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    }
  });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.bringToFront"); await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  // no Emulation.setDeviceMetricsOverride: with it the headless screencast sends a single frame
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: process.env.THEME || "dark" }, { name: "prefers-reduced-motion", value: "no-preference" }] });
  await send("Page.navigate", { url: url + "#ch-" + chapter });
  await sleep(2500);
  await ev(`(function(){var s=document.createElement('style');s.textContent=${JSON.stringify(CSS)};document.head.appendChild(s);})()`);
  // Park the stage in the middle of the viewport, then restart the chapter from its first step.
  const rect = async () => JSON.parse(await ev(`(function(){var st=document.querySelector('#ch-${chapter} .stage');var r=st.getBoundingClientRect();return JSON.stringify({x:r.left,y:r.top,w:r.width,h:r.height});})()`));
  let r = await rect();
  await ev(`window.scrollTo({top:scrollY+${r.y}-${(VH - SH) / 2},behavior:'instant'})`);
  await sleep(600);
  const total = await ev(`(function(){var d=0;document.querySelectorAll('#ch-${chapter} .sc-step').forEach(function(s){d+=+s.getAttribute('data-d')||0});return d;})()`);
  await ev(`(function(){var d=document.querySelectorAll('#ch-${chapter} .pl-dot');if(d[0])d[0].click();})()`);
  await sleep(400);
  r = await rect();
  const crop = { x: Math.round(r.x), y: Math.round(r.y - (SH - r.h) / 2), w: SW, h: SH };
  // Restart the chapter right when the screencast starts, so the clip opens on step 1 at t=0. The headless
  // screencast sometimes delivers one frame and then nothing: if the first second is silent, start over.
  for (let tries = 0; ; tries++) {
    frames.length = 0;
    await send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
    await ev(`(function(){var d=document.querySelectorAll('#ch-${chapter} .pl-dot');if(d[0])d[0].click();})()`);
    await sleep(1200);
    if (frames.length >= 4 || tries >= 6) break;
    await send("Page.stopScreencast"); await sleep(500);
  }
  await sleep(total * 1000 - 1200 + 250);
  await send("Page.stopScreencast");
  await sleep(300);
  if (frames.length < 10) throw new Error("only " + frames.length + " frames");
  // Frames arrive when the compositor draws: write them with their real durations, resample to a steady FPS.
  const t0 = frames[0].t; let list = "";
  frames.forEach((f, i) => {
    const name = String(i).padStart(5, "0") + ".jpg";
    writeFileSync(`${tmp}/${name}`, Buffer.from(f.data, "base64"));
    const next = i + 1 < frames.length ? frames[i + 1].t : t0 + total;
    list += `file '${name}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  list += `file '${String(frames.length - 1).padStart(5, "0")}.jpg'\n`;
  writeFileSync(`${tmp}/list.txt`, list);
  const vf = `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},fps=${FPS},format=yuv420p`;
  const mp4 = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${tmp}/list.txt`, "-t", String(total),
    "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", process.env.CRF || "27", "-profile:v", "high", "-movflags", "+faststart", "-an", out + ".mp4"], { stdio: "inherit" });
  if (mp4.status !== 0) throw new Error("ffmpeg mp4 failed");
  const at = (total * +(process.env.POSTER || 0.55)).toFixed(2);
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", at, "-i", out + ".mp4", "-frames:v", "1", `${tmp}/poster.png`], { stdio: "inherit" });
  spawnSync("cwebp", ["-quiet", "-q", "80", `${tmp}/poster.png`, "-o", out + ".webp"], { stdio: "inherit" });
  console.log(chapter, `${frames.length} frames, ${total}s, crop ${crop.w}x${crop.h}+${crop.x}+${crop.y} ->`, out + ".mp4");
} catch (e) { console.error("ERR", e.message); process.exitCode = 1; }
finally {
  try { ws && ws.close(); } catch (e) {}
  br.kill("SIGKILL");
  if (!process.env.KEEP) rmSync(tmp, { recursive: true, force: true });
  await sleep(300); rmSync(prof, { recursive: true, force: true });
}
