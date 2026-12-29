import { load } from "./vendor/js-yaml.js";
import { LISTS, REEL_STOP, buildReel, findProblems, pick } from "./picker.js";

const TITLES = { out: "Eating out", cook: "Cooking at home" };
const REELS = [
  { names: 18, time: 1800 },
  { names: 25, time: 2400 },
  { names: 32, time: 3000 },
];

const $ = (id) => document.getElementById(id);
const page = document.documentElement;
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");

let items = []; // the list for the current choice
let shown = []; // the options on screen
let spinning = []; // the running reel animations
let turn = 0; // goes up on every new screen or spin, so older ones know to stop
let pressedAt = null; // where the new color starts to spread

/* Reading the lists */

async function readList(kind) {
  const rules = LISTS[kind];
  let text;
  try {
    // "no-cache" asks GitHub whether the file changed, so edits show up soon.
    const response = await fetch(rules.file, { cache: "no-cache" });
    if (!response.ok) throw new Error(response.status);
    text = await response.text();
  } catch {
    return { problems: [`${rules.file} could not be loaded. Check your connection and reload the page.`] };
  }
  try {
    const entries = load(text);
    return { entries, problems: findProblems(entries, rules) };
  } catch (error) {
    const line = error.mark ? ` near line ${error.mark.line + 1}` : "";
    return { problems: [`The text cannot be read${line}: ${error.reason ?? error.message}.`] };
  }
}

/* Changing between screens. The address ends in #out or #cook, so the phone's back button works. */

function currentKind() {
  const kind = location.hash.slice(1);
  return kind in LISTS ? kind : null;
}

async function showScreen() {
  const thisTurn = ++turn;
  const kind = currentKind();
  stopReels();
  spreadColor(kind ?? "menu");

  if (!lessMotion.matches) {
    const leaving = document.querySelector(".screen:not([hidden])");
    const fade = leaving.animate({ opacity: [1, 0] }, { duration: 180, fill: "forwards" });
    await fade.finished;
    fade.cancel(); // the screen is hidden next, so it must not stay faded
  }
  if (thisTurn !== turn) return;

  const previous = document.body.dataset.theme;
  document.body.dataset.theme = kind ?? "menu";
  document.title = kind ? `${TITLES[kind]} · What should we eat?` : "What should we eat?";
  $("menu").hidden = kind !== null;
  $("draw").hidden = kind === null;
  scrollTo(0, 0);
  if (!kind) {
    document.querySelector(`[data-kind="${previous}"]`)?.focus({ preventScroll: true });
    return;
  }

  $("title").textContent = TITLES[kind];
  $("title").focus({ preventScroll: true });
  $("scene-out").toggleAttribute("hidden", kind !== "out");
  $("scene-cook").toggleAttribute("hidden", kind !== "cook");
  $("game").hidden = true;
  $("problem").hidden = true;
  shown = [];

  const { entries, problems } = await readList(kind);
  if (thisTurn !== turn) return;
  if (problems.length > 0) {
    showProblems(LISTS[kind].file, problems);
    return;
  }
  items = entries;
  $("game").hidden = false;
  spin();
}

function showProblems(file, problems) {
  const list = make("ul");
  list.append(...problems.map((problem) => make("li", problem)));
  $("problem").replaceChildren(make("strong", `There is a problem with ${file}`), list);
  $("problem").hidden = false;
}

/** Grows a circle of the new color from the pressed button until it covers the page. */
async function spreadColor(theme) {
  const wash = $("wash");
  wash.getAnimations().forEach((animation) => animation.cancel());
  if (page.dataset.theme === theme) return;

  wash.dataset.theme = theme;
  const { x, y } = pressedAt ?? { x: innerWidth / 2, y: innerHeight / 2 };
  pressedAt = null;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const frames = lessMotion.matches
    ? { opacity: [0, 1], visibility: ["visible", "visible"] }
    : {
        clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        visibility: ["visible", "visible"],
      };
  try {
    await wash.animate(frames, { duration: lessMotion.matches ? 300 : 800, easing: "ease-in-out" }).finished;
  } catch {
    return; // a newer color took over
  }
  page.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(wash).backgroundColor;
}

/* The slot machine */

function stopReels() {
  spinning.forEach((animation) => animation.cancel());
  spinning = [];
  $("machine").classList.remove("spinning", "pulled");
}

async function spin() {
  const thisTurn = ++turn;
  stopReels();

  // The options are decided here. Everything after this line only reveals them.
  const picked = pick(items, 3, shown);
  const before = shown;
  shown = picked;

  const names = items.map((item) => String(item.name));
  $("options").replaceChildren();
  $("spoken").textContent = "";
  $("hint").textContent = "";
  $("spin").hidden = false;
  $("spin").textContent = "Skip";

  const reels = picked.map((item, i) => {
    const strip = make("div");
    strip.className = "strip";
    const first = String(before[i]?.name ?? "?");
    const reel = buildReel(names, first, String(item.name), REELS[i].names);
    for (const name of reel) {
      const cell = make("span");
      cell.append(make("b", name));
      strip.append(cell);
    }
    const frame = make("div");
    frame.className = "reel";
    frame.append(strip);
    return frame;
  });
  $("reels").replaceChildren(...reels);

  if (!lessMotion.matches) {
    void $("machine").offsetWidth; // lets the lever animation start again
    $("machine").classList.add("spinning", "pulled");
    spinning = reels.map((frame, i) => turnReel(frame.firstChild, REELS[i]));
  }

  await Promise.all(
    reels.map(async (frame, i) => {
      try {
        await spinning[i]?.finished;
      } catch {
        return; // the reel was cancelled by a newer turn
      }
      if (thisTurn !== turn) return;
      frame.classList.add("stopped");
      $("options").append(makeOption(picked[i]));
    }),
  );
  if (thisTurn !== turn) return;

  spinning = [];
  $("machine").classList.remove("spinning", "pulled");
  $("spoken").textContent = `Your options: ${picked.map((item) => item.name).join(", ")}.`;
  $("spin").textContent = items.length >= 6 ? "Show three others" : "Spin again";
  $("spin").hidden = items.length <= 3;
  $("hint").textContent =
    items.length <= 3 ? "That is your whole list. Tap one for details." : "Tap one for details.";
}

function turnReel(strip, { names, time }) {
  const cell = strip.firstChild.offsetHeight;
  const rest = new DOMMatrix(getComputedStyle(strip).transform).m42;
  const start = rest - (names - 2 - REEL_STOP) * cell;
  const at = (y) => `translateY(${y}px)`;
  return strip.animate(
    [
      { transform: at(start), easing: "cubic-bezier(.3,.1,.25,1)" },
      { transform: at(rest + cell * 0.12), offset: 0.92, easing: "ease-in-out" },
      { transform: at(rest) },
    ],
    { duration: time },
  );
}

/* The option cards */

function make(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeOption(item) {
  const option = make("details");
  option.className = "option";
  option.name = "option"; // opening one closes the others

  const summary = make("summary");
  const label = make("span");
  label.append(make("strong", item.name));
  const facts = [
    item.cuisine,
    item.minutes && `${item.minutes} min`,
    item.servings && `serves ${item.servings}`,
  ].filter(Boolean);
  if (facts.length > 0) label.append(make("small", facts.join(" · ")));
  summary.append(label);

  const details = make("div");
  details.className = "details";
  const addList = (title, tag, lines) => {
    if (!lines) return;
    const list = make(tag);
    list.append(...lines.map((line) => make("li", line)));
    details.append(make("h3", title), list);
  };
  addList("Our favorites", "ul", item.favorites);
  addList("Ingredients", "ul", item.ingredients);
  addList("Steps", "ol", item.steps);
  if (item.notes) details.append(make("p", item.notes));

  const links = make("div");
  links.className = "links";
  for (const [field, text] of [["maps", "Open in Maps"], ["website", "Website"]]) {
    if (!item[field]) continue;
    const link = make("a", text);
    link.href = item[field];
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    links.append(link);
  }
  if (links.children.length > 0) details.append(links);
  if (details.children.length === 0) details.append(make("p", "No details yet."));

  option.append(summary, details);
  return option;
}

/* Buttons */

function goTo(hash, button) {
  const box = button.getBoundingClientRect();
  pressedAt = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  location.hash = hash;
}

for (const button of document.querySelectorAll(".choice")) {
  button.addEventListener("click", () => goTo(button.dataset.kind, button));
}
$("back").addEventListener("click", () => goTo("", $("back")));
$("spin").addEventListener("click", () => {
  if (spinning.length > 0) skip();
  else spin();
});
$("reels").addEventListener("click", skip);

function skip() {
  spinning.forEach((animation) => animation.finish());
}

addEventListener("hashchange", showScreen);
if (currentKind()) showScreen();
