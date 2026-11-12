// Headless screenshots of the landing page through the Chrome DevTools Protocol (no dependencies:
// Node >= 22 for the built-in WebSocket, and a Chromium browser — Brave by default, BROWSER=... to override).
//   npm run build && npm run preview      (http://localhost:4321; stop with `npx astro preview stop`)
//   node tools/shot.mjs http://localhost:4321/ 1440 900 /tmp/out top:0 fee:.sec-moves@0.545
// A spec is name:scrollY, name:selector@progress or either followed by ~js (run before the shot,
// e.g. a click on a player dot). name:selector@progress (progress through that element's scroll range,
// which is how to land on a given moment of a pinned, scrubbed section).
// Env: SCALE=0.6 (downscale), THEME=light, RM=1 (prefers-reduced-motion), PRE='js' (run before the
// shots, e.g. a click), EVAL='js' (print a value at the end), WAIT=ms after load (2500), STEP=ms
// between shots (1500) — short values catch the intro animation frame by frame.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const [url, W, H, out, ...specs] = process.argv.slice(2);
const port = 9400 + Math.floor(Math.random() * 400);
const prof = out + "-prof";
const br = spawn(process.env.BROWSER || "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", [
  "--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run",
  "--disable-gpu", "--hide-scrollbars", "--window-size=" + W + "," + H, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map();
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json`); const l = await r.json();
      const t = l.find(x => x.type === "page"); if (t) return t.webSocketDebuggerUrl;
    } catch (e) {}
    await sleep(250);
  }
  throw new Error("no browser");
}
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  const wsu = await connect();
  ws = new WebSocket(wsu);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: +W < 600 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: process.env.THEME || "dark" }, { name: "prefers-reduced-motion", value: process.env.RM ? "reduce" : "no-preference" }] });
  await send("Page.navigate", { url });
  await sleep(+(process.env.WAIT || 2500));
  const ev = async expr => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result.value;
  if (process.env.PRE) await ev(process.env.PRE);
  for (const s of specs) {
    const [head, act] = s.split("~");            // name:where~js — js runs after the scroll, before the shot
    const [name, where] = head.split(":");
    let y;
    if (where.includes("@")) {
      const [sel, p] = where.split("@");
      y = await ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});var r=e.getBoundingClientRect();var top=r.top+scrollY;return Math.round(top+(r.height-innerHeight)*${+p});})()`);
    } else y = +where;
    await ev(`window.scrollTo({top:${y},behavior:'instant'})`);
    if (act) await ev(act);
    await sleep(+(process.env.STEP || 1500));
    const info = await ev(`JSON.stringify({y:scrollY,sw:document.documentElement.scrollWidth,iw:innerWidth})`);
    const sc = +(process.env.SCALE || 1); const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: JSON.parse(info).y, width: +W, height: +H, scale: sc } });
    writeFileSync(`${out}-${name}.png`, Buffer.from(shot.data, "base64"));
    console.log(name, info);
  }
  if (process.env.EVAL) console.log("EVAL:", await ev(process.env.EVAL));
} catch (e) { console.error("ERR", e.message); }
finally { try { ws && ws.close(); } catch (e) {} br.kill("SIGKILL"); }
process.exit(0);
