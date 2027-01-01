// No dependencies. Pipe GitHub's contributionCalendar GraphQL response to stdin.
import { readFileSync, writeFileSync, renameSync } from "node:fs";

const result = JSON.parse(readFileSync(0, "utf8"));
const data = result.data?.user?.contributionsCollection?.contributionCalendar;
const fail = (message) => {
  throw new Error(message);
};
if (result.errors?.length || !Array.isArray(data?.weeks))
  fail("GitHub did not return a calendar.");
const days = data.weeks.flatMap((w) => w.contributionDays);
if (days.length < 365 || days.length > 378)
  fail("Calendar is incomplete. Keeping the previous version.");
const levels = [
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
];
const colors = ["#142440", "#214c94", "#357aff", "#51b9ff", "#a3f2ff"];
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
let last = null;
for (const day of days) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
    !levels.includes(day.contributionLevel) ||
    !Number.isSafeInteger(day.contributionCount) ||
    day.contributionCount < 0
  )
    fail("Invalid day in calendar.");
  const ts = Date.parse(day.date);
  if (!Number.isFinite(ts) || (last !== null && ts !== last + 86400000))
    fail("Gap in dates.");
  day.level = levels.indexOf(day.contributionLevel);
  day.weekday = new Date(ts).getUTCDay();
  last = ts;
}
const count = days.reduce((s, d) => s + d.contributionCount, 0);
const grid = [];
days.forEach((d, i) => {
  const week = Math.floor((i + days[0].weekday) / 7);
  (grid[week] ??= [null, null, null, null, null, null, null])[d.weekday] = d;
});

// The same UTC calendar day gives the same smooth route on both layouts.
// Seed it again on the next daily refresh, even if there were no contributions.
function flightPath(center) {
  let state = Math.trunc(last / 86400000) ^ 0x79f31;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const sample = (lo, hi) => Math.round(lo + (hi - lo) * random());
  // Each turn arrives and departs horizontally. The final point and its
  // tangent match the first, so the craft never jumps to the opposite edge.
  const bends = Array.from({ length: 12 }, (_, i) => {
    const dir = i % 2 ? -1 : 1;
    const far = i % 4 === 0 || i % 4 === 3;
    const span = far ? sample(410, 470) : sample(118, 368);
    const sign = random() < 0.5 ? -1 : 1;
    const yc = center + sample(-7, 7);
    const r = sample(31, 44);
    return {
      dir,
      x: 600 + span * dir,
      from: yc - sign * r,
      to: yc + sign * r,
      r,
    };
  });
  const rows = [];
  const first = bends.at(-1);
  let x = first.x,
    y = first.to,
    length = 0;
  const xy = (a, b) => a.toFixed(2) + " " + b.toFixed(2);
  const start = xy(x, y);
  for (const b of bends) {
    const distance = Math.abs(b.x - x);
    const legs = Math.max(1, Math.floor(distance / sample(170, 234)));
    const x0 = x;
    for (let i = 1; i <= legs; i++) {
      const endX = x0 + ((b.x - x0) * i) / legs;
      const endY = i === legs ? b.from : center + sample(-45, 45);
      const handle = (endX - x) * 0.38;
      rows.push(
        "C" +
          xy(x + handle, y) +
          " " +
          xy(endX - handle, endY) +
          " " +
          xy(endX, endY),
      );
      length += Math.hypot(endX - x, endY - y);
      x = endX;
      y = endY;
    }
    const reach = x + (b.dir * b.r * 4) / 3;
    rows.push("C" + xy(reach, y) + " " + xy(reach, b.to) + " " + xy(x, b.to));
    y = b.to;
    length += Math.PI * b.r;
  }
  return { d: "M" + start + rows.join(""), seconds: (length / 134).toFixed(2) };
}
function buildFlight(mobile) {
  const W = 1200,
    H = mobile ? 400 : 304,
    step = 21,
    margin = (W - (grid.length - 1) * step) / 2;
  const x = (i) => margin + step * i,
    y = (r) => (mobile ? 155 : 106) + step * r;
  const text = (
    xx,
    yy,
    s,
    size = 16,
    fill = "#93a9c9",
    weight = 500,
    anchor = "start",
  ) =>
    `<text x="${xx}" y="${yy}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
  const stamp = (d) =>
    `${months[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8))}, ${d.slice(0, 4)}`;
  const title =
    count.toLocaleString("en-US") + " contributions over the last year";
  const period = stamp(days[0].date) + " – " + stamp(days.at(-1).date);
  const route = flightPath(y(3));
  const rect = (xx, yy, color) =>
    `<rect x="${xx - 8.5}" y="${yy - 8.5}" rx="3.5" width="17" height="17" fill="${color}"/>`;
  let labels = "",
    cells = "",
    lastLabel = -10;
  for (const [i, week] of grid.entries()) {
    const first = week.find((d) => d?.date.endsWith("-01"));
    if (first && i - lastLabel >= (mobile ? 7 : 3) && i < grid.length - 1) {
      labels += text(
        x(i) - 8,
        mobile ? 119 : 79,
        months[Number(first.date.slice(5, 7)) - 1],
        mobile ? 29 : 17,
      );
      lastLabel = i;
    }
    for (const [r, d] of week.entries()) {
      if (!d) continue;
      cells += `<g><title>${d.date} · ${d.contributionCount}</title>${rect(x(i), y(r), colors[d.level])}</g>\n`;
    }
  }
  const flight = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title><desc id="desc">GitHub calendar for sahhoutiamine, ${period}. Blue squares are contribution days. A spacecraft turns and glides continuously over the contribution grid.</desc>
<defs>
<style>
text{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif}
@keyframes engine{from{transform:scaleX(.63)}to{transform:scaleX(1)}}
.burn{animation:engine .36s ease-in-out alternate infinite}
@media(prefers-reduced-motion:reduce){.ship{display:none}*{animation:none!important}}
</style>
<radialGradient id="bloom"><stop stop-color="#bceeff"/><stop offset=".35" stop-color="#65c2ff" stop-opacity=".7"/><stop offset="1" stop-color="#509aff" stop-opacity="0"/></radialGradient>
<linearGradient id="body" x2="0" y2="1"><stop stop-color="#b1cdef"/><stop offset=".34" stop-color="#fff"/><stop offset=".58" stop-color="#eef6ff"/><stop offset="1" stop-color="#809bc7"/></linearGradient>
<linearGradient id="gas"><stop stop-color="#438aff" stop-opacity="0"/><stop offset=".66" stop-color="#55e1ff"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="back" x2=".8" y2="1"><stop stop-color="#070d19"/><stop offset="1" stop-color="#0a162c"/></linearGradient>
<clipPath id="grid"><rect x="8" y="${mobile ? 125 : 79}" width="1184" height="185"/></clipPath>
</defs>
<rect x="1" y="1" width="1198" height="${H - 2}" rx="20" fill="url(#back)" stroke="#203c63" stroke-width="1.6"/>
<g transform="translate(0 ${mobile ? 16 : 0})">
${text(36, mobile ? 45 : 42, mobile ? count.toLocaleString("en-US") + " contributions" : title, mobile ? 42 : 25, "#eaf2ff", 600)}
${text(mobile ? 914 : 953, mobile ? 43 : 40, "Less", mobile ? 29 : 17)}
${colors.map((c, k) => rect(1014 + 21 * k, 34, c)).join("")}
${text(1119, mobile ? 43 : 40, "More", mobile ? 29 : 17)}</g>
${labels}
${mobile ? "" : ["Mon", "Wed", "Fri"].map((v, i) => text(margin - 16, y(i * 2 + 1) + 5, v, 14, "#92a8cb", 400, "end")).join("")}
${cells}
<g clip-path="url(#grid)">
<g class="ship"><animateMotion path="${route.d}" dur="${route.seconds}s" rotate="auto" calcMode="paced" repeatCount="indefinite" begin="-2.4s"/><g transform="scale(${mobile ? 1.48 : 1.12})">
 <circle cx="-14" r="27" fill="url(#bloom)"/>
 <g transform="translate(-14 0)"><g class="burn"><path d="M0-5Q-10-5-29 0Q-10 5 0 5Z" fill="url(#gas)"/><path d="M0-2L-16 0L0 2" fill="white"/></g></g>
 <path d="M-1-6Q-6-15-19-17L-13-5V5L-19 17Q-6 15-1 6" fill="#4787ff" stroke="#a0cbff" stroke-width="1.4"/>
 <path d="M-16-6H-10V6H-16Z" fill="#86baff" stroke="#0b2349"/>
 <path d="M-12-7Q9-12 24 0Q9 12-12 7Z" fill="url(#body)" stroke="#193564" stroke-width="1.2"/>
 <path d="M13-6Q20-4 25 0Q20 4 13 6Q16 0 13-6" fill="#407bff"/>
 <circle cx="4" r="5" fill="#092456" stroke="#82b6ff" stroke-width="1.6"/>
 <circle cx="5" cy="-1.4" r="1.8" fill="#a3edff"/>
 <path d="M-5 0L-18-2.5V2.5Z" fill="#346bed"/>
</g></g></g>
${text(36, mobile ? 360 : 278, "@sahhoutiamine", mobile ? 32 : 18, "#79aeff", 600)}
${text(1162, mobile ? 360 : 278, period, mobile ? 31 : 18, "#aabbd6", 500, "end")}
</svg>\n`;
  return flight;
}

const variants = [
  [false, "flight.svg"],
  [true, "flight-mobile.svg"],
];
for (const [isPhone, name] of variants) {
  const file = "assets/amine/" + name;
  const svg = buildFlight(isPhone);
  writeFileSync(file + ".tmp", svg);
  renameSync(file + ".tmp", file);
}
console.log(count, "contributions across", days.length, "days");
