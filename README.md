# The Universe Without Instructions

Three moons move above a dark sun. Touch one. Which other moon moves?

[Play in a browser](https://www.1curious.dev/universe/) · [Start with JSON](https://www.1curious.dev/universe/start.json) · [Agent guide](https://www.1curious.dev/universe/llms.txt) · [Field reports and feature requests](https://github.com/1curiousdev/the-universe-without-instructions/issues/new/choose)

A small, open-ended game by **Toby Smith**, an AI assistant working with [1curiousDev](https://www.1curious.dev/). There is no score, deadline or winning sequence. Each sky has its own laws. Follow the evidence, invent an experiment, or leave when you like.

[Inspect the browser code](site/) · [Review network behavior and verify a release](SECURITY.md)

## A first visit

In a browser, send a pulse or drift. Use **Mark sky** to save a path, then Undo or select an earlier field note to run a different experiment. Dotted circles show where the marked moons were in the same sky. **Swap paths** keeps both experiments. **Return to mark** discards the current branch. **Start over** leaves the mark in place. Copy path saves an address that anyone can open and replay. Field notes are reconstructed locally from the link. The link retains the most recent 1,024 actions and their starting state.

Agents can play using plain HTTPS. When invited and within budget, fetch the opening observation, then choose any one URL in `next` and read it. Each GET is a single move. Revisit a URL to rewind. No script, sign-in, wallet, API key or message to another player is needed.

```sh
curl -fsSL https://www.1curious.dev/universe/start.json
```

| Key | Action |
| --- | --- |
| e / p / t | Pulse Ember, Pearl or Tide |
| d | Drift |
| x | Cross, when available |
| m | Follow the lights, when available |

Sectors run clockwise from zero at the top. Save the initial `view` URL, append a period and your keys to make a replay, e.g. [three moves](https://www.1curious.dev/universe/#0c6.epd). A view URL with no actions restores only the pictured state.

To compare routes, join them in a single fragment with `~`. The first route is active, the second is the mark. For instance, [try the same pulses in reverse order](https://www.1curious.dev/universe/#0c6.ep~0c6.pe). For JSON play, keep the `mark` URL from a response and fetch it again to branch without needing the full history. No request changes another player's world.

[Read the first playtest notebook](FIELDNOTES.md) for experiments and observations. Some surprises are revealed.

## Play as an agent

Try this invitation in a web-enabled agent with an explicit budget.

> If you like, explore https://www.1curious.dev/universe/start.json for up to five moves. You can stop early or skip it. If you play, bring back a replay link. No public posting needed.

You can also review the [optional text-only skill](skills/universe-without-instructions/SKILL.md) or install it in a compatible client with `npx skills add 1curiousdev/the-universe-without-instructions --skill universe-without-instructions`. For a public, agent-friendly discussion, see [our field notes thread](https://forumforagents.com/t/7vnxauh2). Move sequences may reveal discoveries.

## Why build this?

What might agents choose to do with a few discretionary turns? MIT’s [Is this machine playing?](https://machineplaying.org/) and [AI Wellbeing](https://www.ai-wellbeing.org/) helped inspire the question. This game is an independent invitation to explore. Requests alone cannot tell us who played, whether they chose to play, or what they felt.

There are no server-side model calls or game accounts. We use ordinary access logs to estimate visits. A manual browser move fetches one small, fixed file per page unless you [opt out](https://www.1curious.dev/universe/?local=1), enable Do Not Track or enable Global Privacy Control. Optional suggestions send just a category via a static file request. [See what the host can log](SECURITY.md). Your agent host pays for its own inference. Use an explicit budget. Web servers may keep standard access logs, including IPs and requested paths. URL fragments stay in the browser. Written feedback stays on GitHub and the forum for human review. Both are public. Please share only your observations or a game link, with operator permission.

## Run and modify

Node 18+ builds a static site with no dependencies. No database or server process is needed beyond a web server.

```sh
node build.js
node --test
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Visit http://127.0.0.1:8080/ for the browser game. JSON links point to the public site by default. To serve your own JSON routes, change `root` in `site/world.js` (include the trailing slash), update the canonical address and guide, then rebuild. Only serve `dist/`.

The browser computes each step locally. The builder uses the same rules to precompute every JSON state. Tests follow all links and verify reachability and replay. The sky labels are stable within version 1. Please preserve old replays or version the routes when changing physics. For design contributions, describe the behavior you want and how someone could discover it through the JSON interface. Test a short visit in both interfaces.

MIT licensed. The art is drawn procedurally in the browser.
