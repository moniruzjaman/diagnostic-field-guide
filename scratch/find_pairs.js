const fs = require("fs");
const hb = fs.readFileSync("handbook.html", "utf8");
const cards = [...hb.matchAll(/<article class="ph-card">[\s\S]*?<img src="(img\/[^"]+)"[^>]*alt="([^"]+)"[\s\S]*?<h4>([^<]+)<\/h4>[\s\S]*?<span class="badge badge-agent">([^<]+)<\/span>/g)]
  .map(m => ({src: m[1], alt: m[2], title: m[3], badge: m[4]}));

const queries = ["মোজাইক", "হলুদ", "ঘাটতি", "উইল্ট", "ডগা মরা", "ঝাড়ু", "দাগ", "ক্যাপসিড", "মাইট", "মাকড়", "পচা"];
for (const q of queries) {
  const hits = cards.filter(c => c.title.includes(q) || c.alt.includes(q));
  if (hits.length) {
    console.log(`\n[${q}] (${hits.length} hits):`);
    hits.slice(0, 2).forEach(h => console.log(`  ${h.src} | ${h.badge} | ${h.title}`));
  }
}
