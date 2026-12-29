# Food randomizer

A small website that suggests three things to eat. Choose "Eat out" or "Cook", let the slot machine spin, and pick one of the three. To look something up yourself, open "Restaurants" or "Recipes" below them for the full list.

Site: https://rgantonio.github.io/food-randomizer/ (works once GitHub Pages is turned on, see below)

## Update the lists

- Restaurants: [`data/restaurants.yaml`](data/restaurants.yaml)
- Recipes: [`data/recipes.yaml`](data/recipes.yaml)

Open a file on GitHub, press the pencil icon, copy an existing block, change it, and commit to `main`. The site updates itself shortly after.

| List | Required | Optional |
|---|---|---|
| Restaurants | `name`, `cuisine` | `favorites`, `maps`, `website`, `notes` |
| Recipes | `name`, `ingredients` | `steps`, `cuisine`, `servings`, `minutes`, `notes`, `source` |

To keep an entry in the full list but out of the slot machine, add `randomizer: false`. The poke bowl sauces use this.

The `source` of a recipe can be a web link or plain text, such as the name of a cookbook.

Put quotes around any text that contains `: ` or ` #`. If a list has a mistake, the site says which entry to fix.

The lists are public, so leave private details out.

## Turn on the website

1. Open Settings, then Pages.
2. Under "Build and deployment", set Source to "Deploy from a branch".
3. Choose `main` and `/ (root)`, then press Save.

## Run it on your computer

    npm start     # then open http://localhost:8000 (needs Python 3)
    npm test      # needs Node.js 22

There is nothing to install. The design is in [`docs/DESIGN.md`](docs/DESIGN.md).
