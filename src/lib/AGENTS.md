# src/lib rules

- A list's genres are `articles.category` plus the extra `articles.genres`, read through `listGenres` (src/lib/topics.ts); games are filtered by the `games_by_genres` RPC, which counts a game's own genre and those of its published lists. The `genre` URL param on /editorial and /games holds one genre or an array, with `match=all` to require every one. Why: one rule for hubs, chips and the editor's title suggestions (`suggestGenres`), and old single-genre links keep working.
