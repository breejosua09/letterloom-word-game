# Letterloom — path-spell word weaving on a shifting 5x5 grid: thread-chain bonuses, 90-second rounds, 400+ word lexicon

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/breejosua09/letterloom-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/breejosua09/letterloom-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Built for the [make.fun "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) by [@breejosua09](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01). Referral: `dt03mapj`.

## The game

**Letterloom** is an original word game: a 5×5 grid of letters where you spell words by tracing a path across touching letters — like weaving a thread through a loom.

**The twist — the loom shifts.** Every word you weave re-threads the board: each row you used slides one step left, each column slides one step up (wrapping). The next word must be found on a moved board, so no round ever plays the same twice.

**Thread-chain bonus.** A word that shares a letter with the word before it multiplies its points (×2, ×3, …). Rare letters (J, Q, X, Z) pay up to 10 points; longer words earn a length bonus.

**A round:** 90 seconds, as many words as you can weave. The end card shows your score, words woven, best word, longest word and best chain.

## How to play

- **Mouse / touch:** click or drag across touching letters (sides and diagonals), minimum 3 letters. Click the last letter again — or press Enter / the **Weave word** button — to submit.
- **Keyboard:** arrow keys move the cursor, Space picks a letter, Backspace undoes, Esc clears.
- Only real English words from the built-in 400+ word lexicon score; duplicates and non-words are rejected with readable feedback.
- Sound is generated with WebAudio (no sound files); there are no network requests at all.

## Run it

Static files, no build step, no install:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

or serve `game/` with any static HTTP server and open `index.html`.

## Layout

- `game/index.html` + `game/style.css` — page and look
- `game/src/main.js` — round state, submission, timer, end card
- `game/src/board.js` — dealing, adjacency, path lookup, the loom shift
- `game/src/words.js` — the 400+ word lexicon and letter values
- `game/src/scoring.js` — letter points, length bonus, thread-chain multiplier
- `game/src/render.js` — how-to panel, board, feedback banner, end card
- `game/src/input.js` — mouse / drag / keyboard path input
- `game/src/audio.js` — WebAudio bleeps
- `game/src/shots.js` — stages the four screenshot scenes by playing the real game
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 1-howto, 2-play, 3-feedback, 4-end (real renders of this code)

## License

MIT — see [LICENSE](LICENSE).
