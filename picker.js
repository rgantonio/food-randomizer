// The rules of the randomizer. Nothing here touches the page, so it can be tested alone.

export const LISTS = {
  out: {
    file: "data/restaurants.yaml",
    required: ["name", "cuisine"],
    lists: ["favorites"],
    links: ["maps", "website"],
  },
  cook: {
    file: "data/recipes.yaml",
    required: ["name", "ingredients"],
    lists: ["ingredients", "steps"],
    links: ["website"],
  },
};

const isText = (value) => typeof value === "string" || typeof value === "number";
export const isLink = (value) => /^https?:\/\/\S+$/.test(value);
const isEmpty = (value) => value === undefined || value === null || value === "";

/** Returns a list of problems in plain words. An empty result means the list is fine. */
export function findProblems(entries, { required, lists, links }) {
  if (isEmpty(entries)) return ["The list is empty."];
  if (!Array.isArray(entries)) return ['Each entry must start with "- name:".'];

  const problems = [];
  entries.forEach((entry, index) => {
    const label = isText(entry?.name) ? `"${entry.name}"` : `Entry ${index + 1}`;
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      problems.push(`${label} must start with "- name:".`);
      return;
    }
    for (const field of required) {
      if (isEmpty(entry[field])) problems.push(`${label} has no ${field}.`);
    }
    for (const [field, value] of Object.entries(entry)) {
      if (isEmpty(value)) continue;
      if (lists.includes(field)) {
        if (!Array.isArray(value) || value.length === 0) {
          problems.push(`${label}: ${field} must be a list, with "- " before each line.`);
        } else if (!value.every(isText)) {
          problems.push(`${label}: put quotes around any line in ${field} that contains ": ".`);
        }
      } else if (links.includes(field)) {
        if (!isLink(value)) {
          problems.push(`${label}: ${field} must be one link that starts with https://.`);
        }
      } else if (field === "randomizer") {
        if (typeof value !== "boolean") problems.push(`${label}: randomizer must be true or false.`);
      } else if (!isText(value)) {
        problems.push(`${label}: ${field} must be plain text.`);
      }
    }
  });
  return problems;
}

/** Returns a shuffled copy, where every order is equally likely (Fisher-Yates). */
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Leaves out the entries marked "randomizer: false", such as a sauce. */
export const forRandomizer = (items) => items.filter((item) => item.randomizer !== false);

/**
 * Picks `count` different items, each with the same chance.
 * Items in `onScreen` are used only when there are not enough others.
 */
export function pick(items, count = 3, onScreen = [], random = Math.random) {
  const others = items.filter((item) => !onScreen.includes(item));
  const repeats = items.filter((item) => onScreen.includes(item));
  const picked = [...shuffle(others, random), ...shuffle(repeats, random)].slice(0, count);
  return shuffle(picked, random);
}

/** Returns a copy in alphabetical order. Capital letters and accents do not matter. */
export function sortByName(items) {
  return [...items].sort((a, b) =>
    String(a.name).localeCompare(String(b.name), "en", { sensitivity: "base", numeric: true }),
  );
}

/** The position in a reel where the picked name sits. The reel stops here. */
export const REEL_STOP = 1;

/**
 * Builds the names on one reel, from top to bottom. The reel moves down, so it
 * starts near the bottom, showing `first`, and stops near the top, on `last`.
 * One extra name at each end keeps the window full.
 */
export function buildReel(names, first, last, length, random = Math.random) {
  const reel = [];
  for (let i = 0; i < length; i++) {
    const choices = names.filter((name) => name !== reel[i - 1]);
    const from = choices.length > 0 ? choices : names;
    reel.push(from[Math.floor(random() * from.length)]);
  }
  reel[REEL_STOP] = last;
  reel[length - 2] = first;
  return reel;
}
