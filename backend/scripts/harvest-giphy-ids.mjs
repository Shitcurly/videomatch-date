import fs from "node:fs";

const pages = [
  "https://giphy.com/explore/reactions",
  "https://giphy.com/explore/love",
  "https://giphy.com/explore/happy",
  "https://giphy.com/explore/funny",
  "https://giphy.com/explore/excited",
  "https://giphy.com/explore/thank-you",
  "https://giphy.com/explore/hello",
  "https://giphy.com/explore/dance",
  "https://giphy.com/explore/clap",
  "https://giphy.com/explore/hug",
  "https://giphy.com/explore/cry",
  "https://giphy.com/explore/wow",
  "https://giphy.com/explore/yes",
  "https://giphy.com/explore/ok",
  "https://giphy.com/explore/party",
  "https://giphy.com/explore/congrats",
  "https://giphy.com/explore/morning",
  "https://giphy.com/explore/goodnight",
  "https://giphy.com/explore/coffee",
  "https://giphy.com/explore/cat",
  "https://giphy.com/explore/dog",
  "https://giphy.com/explore/high-five",
  "https://giphy.com/explore/thumbs-up",
  "https://giphy.com/explore/facepalm",
  "https://giphy.com/explore/shrug",
];

const ids = new Set();
for (const u of pages) {
  try {
    const r = await fetch(u, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; VMatchBot/1.0)" },
      signal: AbortSignal.timeout(20000),
    });
    const html = await r.text();
    for (const m of html.matchAll(/media\.giphy\.com\/media\/([a-zA-Z0-9]+)\//g)) {
      ids.add(m[1]);
    }
    for (const m of html.matchAll(/i\.giphy\.com\/media\/([a-zA-Z0-9]+)\//g)) {
      ids.add(m[1]);
    }
    for (const m of html.matchAll(/giphy\.com\/gifs\/(?:[\w%-]+-)?([a-zA-Z0-9]{6,})/g)) {
      ids.add(m[1]);
    }
    console.log(u, r.status, ids.size);
  } catch (e) {
    console.log(u, e.message);
  }
}

async function check(id) {
  try {
    const res = await fetch(`https://i.giphy.com/media/${id}/200w.gif`, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 15000) return null;
    if (!(buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46)) return null;
    return id;
  } catch {
    return null;
  }
}

const list = [...ids];
const ok = [];
for (let i = 0; i < list.length; i += 25) {
  const chunk = list.slice(i, i + 25);
  const part = await Promise.all(chunk.map(check));
  for (const id of part) if (id) ok.push(id);
  console.log("verified", ok.length, "/", Math.min(i + 25, list.length));
}

fs.writeFileSync(
  new URL("./verified-giphy-ids.json", import.meta.url),
  JSON.stringify(ok, null, 2),
);
console.log("WROTE", ok.length);
