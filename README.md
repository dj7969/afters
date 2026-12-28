# Krillionhouse

**[Play Krillionhouse](https://cmack7969.github.io/krillionhouse/)**

A free daily house music game: seven prompts, 25 seconds each, and the rarer your answer the further you ride a giant DJ board.

Play it by opening `index.html`. There is nothing to build or install.

- `data.js` is the answer bank. Each entry is `name|level|tags|nicknames`, level 1 (everyone says it) to 6 (one in a million). Tracks also have the artist and year.
- `engine.js` holds the prompts, scoring and answer matching.
- `node check.js` prints how many answers each prompt has and flags duplicates.

A fan-made tribute, not affiliated with Krillion.

## Reported answers

Players can report rejected answers, which opens an issue here. A robot (`.github/workflows/answers.yml`) checks each track against Apple's music catalogue and replies.

- Reports from the repository owner: verified tracks go into `community.js` and the site rebuilds.
- Reports from anyone else: nothing changes until the owner adds the `approved` label.
- Anything it can't verify gets the `needs review` label.
