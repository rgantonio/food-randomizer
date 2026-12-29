import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { load } from "../vendor/js-yaml.js";
import { LISTS, REEL_STOP, buildReel, findProblems, forRandomizer, isLink, pick, sortByName } from "../picker.js";

const items = (n) => Array.from({ length: n }, (_, i) => ({ name: `Item ${i}` }));

test("picks three different items", () => {
  const list = items(10);
  for (let i = 0; i < 500; i++) {
    const picked = pick(list);
    assert.equal(picked.length, 3);
    assert.equal(new Set(picked).size, 3);
  }
});

test("shows every item when the list has fewer than three", () => {
  for (const n of [0, 1, 2]) {
    const list = items(n);
    assert.deepEqual(new Set(pick(list)), new Set(list));
  }
});

test("gives every item the same chance, in every position", () => {
  const list = items(8);
  const draws = 40000;
  const counts = [0, 1, 2].map(() => new Map(list.map((item) => [item, 0])));
  for (let i = 0; i < draws; i++) {
    pick(list).forEach((item, place) => counts[place].set(item, counts[place].get(item) + 1));
  }
  for (const count of counts) {
    // 1 in 8 for each place. The margin is about 7 standard deviations.
    for (const n of count.values()) assert.ok(Math.abs(n / draws - 1 / 8) < 0.012);
  }
});

test("the next draw leaves out the three on screen", () => {
  const list = items(6);
  const first = pick(list);
  for (let i = 0; i < 200; i++) {
    assert.ok(pick(list, 3, first).every((item) => !first.includes(item)));
  }
});

test("the next draw fills up from the screen when too few others remain", () => {
  const list = items(4);
  const first = pick(list);
  const other = list.find((item) => !first.includes(item));
  for (let i = 0; i < 200; i++) {
    const next = pick(list, 3, first);
    assert.equal(new Set(next).size, 3);
    assert.ok(next.includes(other));
  }
});

test("a reel starts on the old name and stops on the picked one", () => {
  for (const names of [["A", "B", "C", "D"], ["A"]]) {
    const reel = buildReel(names, "?", "A", 20);
    assert.equal(reel.length, 20);
    assert.equal(reel[REEL_STOP], "A");
    assert.equal(reel[18], "?");
  }
});

test("the full list is sorted by name and keeps every entry", () => {
  const list = ["pizza", "Éclair", 1890, "Adobo", "Zucchini"].map((name) => ({ name }));
  const sorted = sortByName(list).map((item) => item.name);
  assert.deepEqual(sorted, [1890, "Adobo", "Éclair", "pizza", "Zucchini"]);
  assert.equal(list[0].name, "pizza"); // the original order is untouched
});

for (const [kind, rules] of Object.entries(LISTS)) {
  test(`${rules.file} has no mistakes`, async () => {
    const text = await readFile(new URL(`../${rules.file}`, import.meta.url), "utf8");
    assert.deepEqual(findProblems(load(text), rules), [], kind);
  });
}

test("a recipe's source can be a link, plain text or missing", () => {
  const recipe = "- name: A\n  ingredients: [x]\n  steps: [y]\n";
  for (const source of ["", "  source: https://example.com/a", "  source: Mom's cookbook, page 12", "  source:"]) {
    assert.deepEqual(findProblems(load(recipe + source), LISTS.cook), []);
  }
  assert.ok(isLink("https://example.com/a?b=c"));
  for (const text of ["Mom's cookbook", "see https://example.com", "javascript:alert(1)", 12, undefined, null]) {
    assert.ok(!isLink(text));
  }
});

test("entries marked randomizer: false are never drawn", () => {
  const yaml = "- name: Soup\n  cuisine: Thai\n- name: Sauce\n  cuisine: Thai\n  randomizer: false\n";
  assert.deepEqual(findProblems(load(yaml), LISTS.out), []);
  assert.deepEqual(forRandomizer(load(yaml)).map((item) => item.name), ["Soup"]);
  assert.match(findProblems(load(yaml.replace("false", "no")), LISTS.out)[0], /true or false/);
});

test("a recipe can do without steps", () => {
  assert.deepEqual(findProblems(load("- name: A\n  ingredients: [x]"), LISTS.cook), []);
});

test("mistakes in a list are explained", () => {
  const out = (yaml) => findProblems(load(yaml), LISTS.out);
  const cook = (yaml) => findProblems(load(yaml), LISTS.cook);
  assert.deepEqual(out("- name: A\n  cuisine: Thai"), []);
  assert.deepEqual(out("- name: 1890\n  cuisine: Thai\n  maps:"), []);
  assert.match(out("")[0], /empty/);
  assert.match(out("name: A")[0], /start with "- name:"/);
  assert.match(out("- A")[0], /Entry 1 must start/);
  assert.match(out("- name: A")[0], /"A" has no cuisine/);
  assert.match(out("- name: A\n  cuisine: Thai\n  favorites: Curry")[0], /must be a list/);
  assert.match(out('- name: A\n  cuisine: Thai\n  maps: "javascript:alert(1)"')[0], /https/);
  assert.match(cook("- name: A\n  ingredients: [x]\n  steps:\n    - Note: stir")[0], /quotes/);
});
