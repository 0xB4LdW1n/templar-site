// The social card (og:image, 1200 × 630) of the page this runs in: the link preview Telegram, WhatsApp, X and the
// others show. It takes the page's own name, title and drawing and lays them out again with the site's tokens,
// so the card follows the site: change the title or the knights, render again. A tool, not part of the site.
//
//   npm run dev                                   (http://localhost:4321)
//   RM=1 WAIT=1500 STEP=300 PRE="$(cat tools/og.js)" node tools/shot.mjs http://localhost:4321/ 1200 630 /tmp/og card:0
//   cp /tmp/og-card.png public/assets/img/og-wallet.png
//
// One card for each product and language:
//   /          → og-wallet.png       /en/       → og-wallet-en.png     (wallet home, wallet docs)
//   /lend/     → og-lend.png         /en/lend/  → og-lend-en.png       (Lend, its preview, the protocol docs)
// RM=1 (reduced motion) makes the drawings show their resting frame at once. The card is dark, like the old one;
// THEME=light renders it on paper. Give the image a new file name when it changes: previews are cached by URL
// (Telegram's is refreshed by sending the page's address to @WebpageBot).
(() => {
  const q = (s) => document.querySelector(s);
  const lend = !!q(".lend");
  const art = q(lend ? ".tc-wrap" : ".wh-knight .tk");
  const card = document.createElement("div");
  card.className = "ogc";
  card.innerHTML =
    '<div class="ogc-copy">' +
    '<p class="ogc-brand"><img src="/assets/img/templar-cross.svg" alt=""><span></span></p>' +
    '<div><p class="ogc-state"><i></i><span></span></p><h1 class="display"></h1></div>' +
    '<p class="ogc-url">templar.red</p>' +
    "</div>" +
    '<div class="ogc-art"></div>';
  card.querySelector(".ogc-brand span").textContent = lend ? "Templar Lend" : "Templar Wallet";
  card.querySelector("h1").textContent = q("h1").textContent.trim();
  const state = lend ? q(".soon-state") : null;
  if (state) card.querySelector(".ogc-state span").textContent = state.textContent.trim();
  else card.querySelector(".ogc-state").remove();
  card.querySelector(".ogc-art").append(art);

  const style = document.createElement("style");
  style.textContent = `
    html, body { margin: 0; height: 630px; overflow: hidden; background: var(--bg); }
    .ogc { box-sizing: border-box; width: 1200px; height: 630px; display: grid; grid-template-columns: minmax(0, 1fr) auto;
      column-gap: 56px; padding: 64px 72px; background: var(--bg); color: var(--ink-strong); }
    .ogc-copy { display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
    .ogc p, .ogc h1 { margin: 0; }
    .ogc-brand { display: flex; align-items: center; gap: 16px; font: 500 32px/1 var(--display); letter-spacing: 0; }
    .ogc-brand img { width: 44px; height: 44px; }
    .ogc .ogc-state { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; font-size: 26px; line-height: 1.2; color: var(--muted); }
    .ogc-state i { width: 12px; height: 12px; border-radius: 50%; background: var(--warn); }
    .ogc h1 { font-size: ${lend ? 62 : 60}px; }
    .ogc-url { font-size: 24px; line-height: 1; color: var(--muted); }
    /* the two knights' drawing keeps an empty margin on each side: let the right one hang out of the card's padding */
    .ogc-art { align-self: center; width: ${lend ? 660 : 440}px; margin-right: ${lend ? -70 : 0}px; }
  `;
  document.body.replaceChildren(style, card);
})();
