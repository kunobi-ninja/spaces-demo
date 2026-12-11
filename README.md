# Spaces demo

Examples of what you can make in a Kunobi space: plans, tools and games for everyday life and for work. Open `index.mdx` for the gallery.

## Open it in Kunobi

In a Kunobi build with Git import (local, dev or unstable), add a space with **From a Git URL…** and paste this repository's URL. Kunobi clones it into your spaces folder and opens the gallery.

## Try on the web

Some demos can be tried in a browser, with no Kunobi installed. `hosted.json` lists which. Open one from the gallery in Kunobi and choose **Try on the web**. A session lasts 30 minutes, and nothing is kept when it ends. The demos in `embedded.json` play right inside the ideas page on kunobi.com.

## Make one yours

Each example keeps its data in its own folder. Change it on the page, or ask your AI to, and everyone with the space sees the change. Kunobi and the website show each demo's prompts (its front matter `prompts`) under it, ready to copy into your AI.

| Example | Folder | Saved on the page | Data files |
| --- | --- | --- | --- |
| Finding a home, together | `home-hunt/` | Each person's take on a home | `data/homes.json`, `data/people.json` |
| A weekend in Lisbon | `trip/` | What is booked | `data/places.json` |
| A 40th birthday party | `event/` | Replies and seating | `data/event.json` |
| Shared house costs | `expenses/` | Expenses and payments | `data/group.json` |
| Dinners this week | `meals/` | The week and the shopping list | `data/recipes.json` |
| Sol Bakery team space | `team/` | The task board | `data/team.json`, `wiki/` |
| Monthly report | `monthly-report/` | | `data/report.json` |
| Hiring, side by side | `hiring/` | Stages and quick verdicts | `data/hiring.json` |
| Content calendar | `content-calendar/` | Post dates and status | `data/calendar.json` |
| Launch room | `launch-room/` | The page's blocks, the checklist and the decisions | `data/room.json`, the `.md` pages |
| Goals for the quarter | `quarter-goals/` | The page's blocks, the goals and their results | `data/quarter.json` |
| This week | `this-week/` | The page's blocks and the to-dos | `data/week.json` |
| Study group | `study-group/` | The page's blocks and the assignments | `data/group.json` |
| Dino Snack | `dino-snack/` | | `KID` at the top of `index.mdx` |
| Quiz Night | `quiz-night/` | Team scores | `data/quiz.json` |
| A birthday film | `birthday-film.mdx/` | | `data/film.json` |
| Seed pitch | `pitch-deck.mdx/` | | `data/deck.json` and the slide text in `full.mdx` |
| Felipe, in 3D | `scan-viewer/` | | `data/scene.json` |
| Music Jam | `music-jam/` | The pattern, one track per person | `data/pattern.start.json` |
| Flat tour | `flat-tour/` | Pins and their comments | `data/flat.json`, `data/pins.start.json` |
| Cat chase | `cat-chase/` | Nothing: the game lives in a room while someone has it open | |

## Ninja: Kubernetes examples

These read the cluster you have selected in Kunobi. They need Kunobi with Ninja mode, and each time you open one, it asks before it watches your cluster ("Allow this page"). Without a cluster they show sample data, read-only. The pages never change the cluster: they show the commands for you to run.

| Example | Folder | Saved on the page | Sample data |
| --- | --- | --- | --- |
| Cluster dashboard | `cluster-dashboard/` | "Known" marks | `data/cluster.json` |
| A stuck upgrade, investigated | `incident/` | Timeline, status and follow-ups | `data/cluster.json`, `data/timeline.start.json` |
| Blast radius | `blast-radius/` | Checklist and notes per object | `data/cluster.json`, `data/review.start.json` |
| Stuck HelmRelease runbook | `runbook/` | Runs and their check results | `data/cluster.json`, `data/runs.start.json` |
| On-call handover | `on-call-handover/` | Acks, owners and comments | `data/cluster.json`, `data/items.start.json` |

## Where the data lives

What a page saves lives in a LiveStore, defined in `.kunobi/stores/<name>/store.json`. A new copy of the space starts each store from its starting data: the `*.start.json` file beside it, or `data/week.json` and `data/shopping.json` for meals. Kunobi keeps a readable JSON copy of each store next to the example, so you and your AI can still read it as a file. Ask your AI to change a store's data and it edits the store, not the copy.

Every place that shows these pages opens their stores; a preview starts them from their starting data and keeps changes only while it is open. The people, numbers and places are made up. The Kubernetes samples come from a real cluster, with its names changed.

## Languages

Every page follows Kunobi's language. Each is written in one language and translated by the files in its `locales/` folder; the maintainers translate new and changed text. See [Languages](CONTRIBUTING.md#languages).

## Contributing

New demos and fixes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Every pull request is reviewed by a maintainer. `gallery.json` picks the demos Kunobi's home and Get started show.

## License

The demos are licensed under the [Apache License 2.0](LICENSE), except material credited below under its own license.

## Credits

Felipe is "[ChatGPT dots - Felipe](https://superspl.at/scene/ca6a4c9b)" by abstrakt, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see `scan-viewer/CREDITS.md` for the changes made. Maps use © OpenStreetMap contributors.
