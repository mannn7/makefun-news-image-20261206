# Sunday 6 December 2026: 44 dated stories, 14 regions — Hamas chief killed in Gaza, 8 hostages dead at Reko Diq, 12 dead in Ukraine strikes, 5 tankers ablaze claim in Hormuz

![make.fun badge](https://make.fun/badge/news-image-20261206.svg)
![rank](https://make.fun/badge/news-image-20261206/mannn7/makefun-news-image-20261206/rank.svg)
![reward](https://make.fun/badge/news-image-20261206/mannn7/makefun-news-image-20261206/reward.svg)

Bounty: https://make.fun/bounty/news-image-20261206

One 1024x1024 PNG summing up Sunday 6 December 2026: a dated masthead,
three hero stories (Gaza, Reko Diq, Ukraine), a dotted world map with
numbered pins 1-44 and a pin legend, 41 further story cards grouped by
region, a "day in numbers" strip, a UTC timeline, and a DATE CHECK box
naming big stories excluded because they happened on other days. Every
story carries a source-status badge (OFFICIAL / CONFIRMED / REPORTED /
CLAIM); claims labelled CLAIM are unverified assertions by one side.

## Run

```
node main.ts
```

This writes `/output/entry.png` (1024x1024, under 1 MiB). Node 22,
standard library only (`node:fs`, `node:zlib`, `node:path`), no network.
All drawing is procedural code — a hand-built vector font, a dotted
world map, and simple scene silhouettes — with a small PNG encoder
(zlib deflate + CRC) written in the program itself. Output is
deterministic: repeated runs produce byte-identical files.
`MAKEFUN_OUTPUT_DIR` may be set to redirect the output directory for
local testing; the default is `/output`.

## Disclosure

This entry was built with the assistance of an AI agent, as required to
be disclosed under the make.fun competition rules. The agent wrote the
program in recorded sessions; the news selection was date-audited so
that every story shown happened, or was first reported/decided, on
Sunday 6 December 2026.
