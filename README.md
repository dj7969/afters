# Afters

**[Play Afters](https://dj7969.github.io/krillionhouse/)**

A free daily house music game: seven prompts, 25 seconds each, and the rarer your answer the deeper you dive down an endless DJ board.

Play it by opening `index.html`. There is nothing to build or install.

- `data.js` is the answer bank. Each entry is `name|level|tags|nicknames`, level 1 (everyone says it) to 6 (one in a million). Tracks also have the artist and year.
- `engine.js` holds the prompts, scoring and answer matching.
- `extras.js` holds streaks, the crate, the fader lights, the room lights and the share picture.
- `check.html` looks up every stored answer on Deezer and lists the ones it can't find.
- `node check.js` prints how many answers each prompt has and flags duplicates.

A fan-made tribute, not affiliated with Krillion.

## How answers are scored

`lookup.js` checks every answer live. Deezer covers tracks and artists; Wikipedia covers artist facts, clubs, labels, gear, festivals and styles. Popularity becomes a depth from 0 to 100 using the `CHART` table at the top of that file, and depth sets the level. Answers in `data.js` average our own rating with live popularity, and still work if the databases are down. Open `test.html` to see the live results for a set of sample answers.

## Reported answers

Players can report rejected answers, which opens an issue here. A robot (`.github/workflows/answers.yml`) checks each answer against the same databases and replies.

- Reports from the repository owner: verified answers go into `community.js` and the site rebuilds.
- Reports from anyone else: nothing changes until the owner adds the `approved` label.
- Anything it can't verify gets the `needs review` label.
