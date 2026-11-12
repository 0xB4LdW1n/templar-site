// Writes <dir>/_headers: the HTTP security headers Cloudflare Pages sends with every file of the site
// (GitHub Pages cannot send any; the file is inert there). Runs after every build:
//   npm run build                                          (astro build, then this on dist/)
//   node tools/security-headers.mjs ../../templar-site/soon    (the holding page, by hand)
// The Content-Security-Policy allows no inline script except the ones in the built pages: each inline
// <script> is hashed here, so a changed script gets its new hash on the next build and nothing else can
// run. Inline styles stay allowed (58 style="" attributes per landing, GSAP and React set styles).
// The build fails on what the policy would silently break: inline event handlers (onclick="…"),
// javascript: links, a policy line too long for Cloudflare (2000 chars), an expired security.txt.
// Moving off Cloudflare later: the same headers go into the new server's config (nginx add_header, Caddy
// header), copied from the _headers it writes.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const dir = process.argv[2] || "dist";
const walk = d => readdirSync(d, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const pages = walk(dir).filter(f => f.endsWith(".html"));
if (!pages.length) { console.error(`security-headers: no .html under ${dir}`); process.exit(1); }

const hashes = new Set(), errors = [];
for (const page of pages) {
  const html = readFileSync(page, "utf8"), name = relative(dir, page);
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1]?.toLowerCase();
    // JSON-LD and other data blocks never run, so they need no hash.
    if (type && !["module", "text/javascript", "application/javascript"].includes(type)) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  for (const [tag] of html.matchAll(/<[a-z][^>]*\son[a-z]+\s*=[^>]*>/gi)) errors.push(`${name}: inline handler ${tag.slice(0, 80)}`);
  if (/(?:href|src|action)\s*=\s*["']\s*javascript:/i.test(html)) errors.push(`${name}: javascript: URL`);
}

const csp = [
  "default-src 'none'",
  ["script-src 'self'", ...[...hashes].sort()].join(" "),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");
if (csp.length + 27 > 2000) errors.push(`Content-Security-Policy is ${csp.length} chars, Cloudflare stops at 2000`);

// security.txt (RFC 9116) must not outlive its Expires date: fail once expired, warn two months ahead.
const sec = join(dir, ".well-known/security.txt");
if (existsSync(sec)) {
  const exp = Date.parse((readFileSync(sec, "utf8").match(/^Expires:\s*(\S+)/m) || [])[1]);
  if (!exp) errors.push(".well-known/security.txt has no valid Expires");
  else if (exp < Date.now()) errors.push(".well-known/security.txt has expired: move Expires a year ahead");
  else if (exp - Date.now() < 60 * 864e5) console.warn("security-headers: security.txt expires within 60 days");
}

if (errors.length) { console.error("security-headers:\n  " + errors.join("\n  ")); process.exit(1); }

writeFileSync(join(dir, "_headers"), `# Written by tools/security-headers.mjs (SquidProtocol/LendingPage) on every build: edit that, not this.
/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin

# The *.pages.dev copies of the site stay out of search results: templar.red is the address.
https://:project.pages.dev/*
  X-Robots-Tag: noindex
https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex
`);
console.log(`security-headers: ${dir}/_headers, ${pages.length} pages, ${hashes.size} inline scripts hashed`);
