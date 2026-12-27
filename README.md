# westeros-north-map
The mythical lore of north, "the real north" always fascinated me which the GOT show barely touches it. There is a lot in the books by GRRM, confirmed, indicated and speculated fan theories. Its a fun little project to try and visualize the "real north". Not everything will be accurate or lore accurate/confirmed but lets explore.

## The True North

A watercolour map of Westeros drawn entirely in code. It focuses on the North, the Wall and the lands beyond it, up to the Lands of Always Winter.

- Zoom into Winterfell or the cave of the three-eyed crow and each opens as its own painting, with named parts.
- Every note says where its lore comes from: the books, a legend told in the books, a reader theory, a fan map or only the TV show.
- "Ways past the Wall" numbers eleven ways over, under, through and round the Wall.

## Run it

The map is plain web files with no build step. Browsers don't load it straight from the disk, so start any small web server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is here

| File | What it is |
|---|---|
| `index.html` | The page: layout, menus and notes |
| `true-north.js` | The map: places, lore and all the painting |
| `true-north-search.js` | The search |
| `westeros-geo-true-north.json`, `westeros-fields-true-north.png` | The shape of the land: coasts, rivers, roads, forests, mountains |
| `vendor/` | React 18.3.1 (MIT license) and the small runtime that shows the page |

## Credits

An unofficial fan map. Not connected with George R.R. Martin, the publishers of the books or HBO.

The shape of the land was traced from existing maps of Westeros, fan maps among them, and the places were checked against the official ones. The painting is new. The lore notes are paraphrased and link to their sources, mostly [A Wiki of Ice and Fire](https://awoiaf.westeros.org). The lettering is IM Fell English by Igino Marini, loaded from Google Fonts.
