# Food randomizer: design

## Purpose
Help two people decide what to eat. The site suggests three options at random, and they choose one. They can also look through the full lists themselves.

## How it is used
1. Open the site on a phone or computer.
2. Choose "Eat out" or "Cook".
3. The page changes color, and three slot machine reels spin and stop on three different options.
4. Tap an option to see its details, or press "Show three others".

To skip the randomizer, choose "Restaurants" or "Recipes" below the two main boxes. Each shows its whole list from A to Z, and tapping an entry opens the same details.

A restaurant shows its cuisine, favorite dishes, notes, and map and website links.
A recipe shows its ingredients, steps, servings, cooking time, notes and source. A source that is a link becomes a "Source" button, and any other source is shown as text.
Optional fields that are left out are not shown.

## How it works
- The project is a public GitHub repository, and GitHub Pages serves it as a website.
- The page is plain HTML, CSS and JavaScript. There is no build step, server, account or database.
- The browser loads the two YAML files and does the random picking itself.
- A copy of the js-yaml library in the repository reads the YAML.

    index.html               the page
    style.css                the look, designed for phones first
    app.js                   loads the lists, changes screens, spins the reels, shows the cards
    picker.js                the picking rule, sorting and the list checks, testable without a browser
    tests/                   automatic tests, also run by GitHub on every change
    vendor/                  copied files: the js-yaml library and the Nunito font
    data/restaurants.yaml    edited by hand
    data/recipes.yaml        edited by hand

## Style
Calm, elegant and neat: pastel colors, plenty of empty space, rounded cards, soft shadows and one clear font.

| Screen | Page color | Art |
|---|---|---|
| Start menu | Pastel green | Two large illustrated boxes, with two smaller ones below |
| Eat out | Pastel red | A small restaurant scene |
| Cook | Pastel blue | A steaming pot with ingredients |
| Restaurants | Pastel orange | A map with pins |
| Recipes | Pastel purple | An open cookbook with kitchen tools |

- Text stays dark on every background, so it is easy to read.
- The art is original SVG (drawings written as code), so it stays sharp and loads fast.
- All colors are defined once at the top of `style.css`.

## Animation
- **Choosing:** the new color spreads out from the box that was pressed, and the art for that screen moves in. Going back returns the page to green. The phone's own back button works too.
- **Drawing:** three reels spin through names from the chosen list. They slow down and stop one after another, in about three seconds. Tapping the reels, or "Skip", goes straight to the result.
- **Fairness:** the three options are picked before the reels move. The animation only reveals them.
- **Reduced motion:** if the device asks for less motion, colors fade gently and the result appears without spinning.

## Picking rule
- Every item in the chosen list has the same chance, except those marked `randomizer: false`. These are only in the full list. The poke bowl sauces use this, because a sauce is not a meal.
- The three options are always different items.
- "Show three others" leaves out the three on screen. If fewer than three others remain, it fills up from the ones on screen.
- With fewer than six items, the button says "Spin again", because some options must repeat.
- If a list has three items or fewer, the site shows all of them and hides the button.

## When a list has a mistake
The site names the file and the problem, instead of showing an empty page.

## How we know it works
- Automatic tests cover the picking rule, including short lists, and check that both YAML files have the required fields.
- Tests also check that the reels stop on the options that were picked.
- All four screens, the cards and the animations are checked at phone width and on a desktop.

## What it will not do
- Remember past meals or avoid repeats between visits.
- Edit the lists from the site.
- Keep the lists private: anyone with the link can read them.
