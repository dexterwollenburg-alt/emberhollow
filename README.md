# Emberhollow

A quiet, single-player skilling game: walk the island, gather, craft and fight, and train every skill to 99. All art and models are built in code; the 3D view uses three.js (in `lib/`, MIT licence).

Play online and install it on a phone: https://dexterwollenburg-alt.github.io/emberhollow/ (in Chrome: menu, Add to Home screen / Install app). Once installed it works offline.

## Updating

- Before each push run `node tools/bump.js "what changed"` so the in-game **Menu → Check for update** button sees the new version.
- When you change a game file, also raise the `?v=` number on the links in `index.html`.
