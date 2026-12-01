# the-measurement-trap

Shared engineering standard: @.claude/engineering-standards.md. It applies to all work in this repository. This file adds what is specific to the project, and wins where the two disagree.

Companion site for *The Measurement Trap*: seven essays on what Indian official
statistics count, when, and what follows from the gaps. Eleventy, static output,
deployed from `_site`.

## Commands

```bash
npm ci
npx eleventy                 # build to _site
npm run serve                # local preview
node scripts/check.mjs       # checks, run by CI after the build
node scripts/check-copy.mjs  # the writing rules, run by CI after the build
```

`scripts/check.mjs` and `scripts/check-copy.mjs` inspect `_site`, so build before running them.

## Writing rules, and the check that holds them

Everything the site says in its own voice follows the author's rules: plain full
sentences, no em dashes, no banned stock words, and no "not X but Y" turn (state
the claim). `scripts/check-copy.mjs` reads the built pages, including meta
descriptions, alt text and aria labels, and fails on an em dash, a word from
`BANNED`, or a "not X but Y" or "not only" turn. Fix a failure by rewriting the
sentence. Swapping the character leaves the sentence as it was.

Every `<blockquote>` is exempt, because on this site a blockquote is always
someone else's words: an endorsement or a reviewer's excerpt. Those are printed
as given, double hyphens and all, and are never edited to pass the check. Other
quoted matter can carry `data-verbatim`.

The check cannot see a plain `rather than` contrast, so `--report` lists them
without failing. Most are ordinary comparisons ("households rather than
schools"); read each before changing it. It also cannot see text that is only in
an image, such as `og-image.png` and the share card.

## A site about measurement should be measured

There was no CI here at all, not even a check that the build still ran. That is
now `.github/workflows/ci.yml`, and the build is the cheapest test the repository
has: a malformed frontmatter block or a broken template fails there rather than
on the deployed page.

The checks cover what breaks without erroring:

- **Frontmatter completeness.** `article.njk` reads `title`, `dek`, `kicker`,
  `author`, `date` and `readtime`. An essay missing one renders with an empty
  kicker and no byline, and looks merely odd rather than broken.
- **Chart accessible names.** Every essay carries two inline SVGs, fourteen in
  all. One without `aria-label`, `aria-labelledby` or `role="img"` is announced
  as nothing at all by a screen reader while looking correct on screen.
- **Cross-links between essays.** A renamed slug leaves the links to it pointing
  nowhere, and Eleventy will not complain.
- **The OpenDyslexic face is shipped, not just its licence.** If the `.woff2`
  files go missing the reading-font toggle falls back silently to the default.
- **Every internal link in the built site resolves to a file.** Added 1 December
  2026, and it closed a real gap: the cross-link check above reads the essay
  sources, so nothing had ever looked at the links between the four top-level
  pages. The pages link each other the way the host serves them, without the
  extension (`href="works"` on the home page, which Netlify answers from
  works.html), so the check resolves a link the way a browser and the host
  resolve it together: against the directory holding the page, then allowing
  the extension and the index file the host adds. Three faults were injected
  and each fails, including a page-relative asset link on an essay page, which
  is the case that proves the base directory is right.

  The weekly lychee crawl had been failing on exactly these seven links since
  the day it was written, calling every one of them broken because it resolved
  them against the filesystem alone. All seven answer 200 on whatcounts.in, so
  it was a false failure and nobody could act on it. It now passes
  `--fallback-extensions html`, which is the host's own rule, and pins
  `lycheeVersion` because the flag belongs to the binary rather than to the
  action and the job runs weekly with no commit behind it.

## The claims check out

Spot-verified on 2026-09-22, because a site arguing that numbers are mishandled
has to get its own right:

- **"Ninety-six years between counts"**: the last published caste enumeration
  was the 1931 census, and the next is the 2027 census. Ninety-six years.
- **"Eleven years without a number"**: the consumption expenditure survey ran in
  2011-12, the 2017-18 round was conducted and never released, and the next
  published round was 2022-23, making the published interval eleven years. The
  essay states the suppression explicitly rather than letting the gap imply it.
- **"The custody of six point one"**: the first annual PLFS report, July 2017 to
  June 2018, put unemployment at 6.1 per cent, the highest since the series
  began in 1972-73.

If an essay's central figure changes, change the title with it. The titles are
the claims.

## The home page is typed by hand, so two of its lists are checked

`index.html` is copied through by Eleventy as written. It is no template, so
the essay index under the contents strip (`nav.essayindex`) is a hand-typed
list. When an essay is added, renamed or retitled, edit that list and its
count; `scripts/check.mjs` fails until the list names every essay by its own
frontmatter title. A chip carries the figure in the essay's title, or its
kicker where the title has no figure.

Six long blocks on the home page are `<details class="fold">`: the chronology
table, the reading list and four of the five groups of advance praise. They
are closed in the markup, which is what keeps the page short on a phone when
script is off (28,202px before 19 November 2026, 17,759px after, at 390px
wide). A script opens them at 700px and wider and before printing, and the
praise filter opens the group it selects. Each summary states how many items
it holds, and the check compares that number with the contents. A new long
block should fold the same way; a new endorsement needs its group's count
raised.

On essay pages the byline moves into the left margin at 1200px and wider
(`assets/writing.css`). It is positioned outside the 44rem column, so the text
and the wide figures stay where they were. The notes link there counts the
essay's footnotes at build time.

## The colours were checked against white, and the page is not white

Audited with axe over the built site in both colour schemes at 390x844 and
1280x900: 48 serious or critical nodes before, 0 after.

- **`--faint` #767676** is 4.54:1 on white and **4.01:1 on `--desk` #F3F1EA**,
  which is the background it is actually painted on. It is the masthead,
  the dateline and the source line on every essay. `#6B6B6B` clears both.
  The token is declared three times — `assets/writing.css`, `works.html` and
  `index.html` — so a value fixed in one is fixed in one.
- **`--link` is dark on a light page and light on a dark one**, so the ink on
  the selected theme button could not be a literal `#fff`: 2.15:1 in dark mode,
  on the control the reader had just pressed. `--on-link` now flips with it.
- **`CLAUDE.md` was being published.** Eleventy rendered it to `/CLAUDE/` — a
  public page with no `<title>`, no `lang` attribute and 119px of horizontal
  overflow on a phone. It is in `.eleventyignore` now. Anything you add at the
  repository root that is not meant for readers needs the same.
- The WhatsApp share pill's `#128C4A` was 4.3:1 on white; the privacy link sat
  inside a sentence distinguished by colour alone, at 2.36:1 against the text
  around it; and the BibTeX block scrolls sideways on a phone with no keyboard
  route into it.

## The js-yaml advisory

`npm audit` reported one high: GHSA-2883-xcg3-v3hh, where `maxTotalMergeKeys`
does not bound CPU use on an empty merge source. It reaches this build through
Eleventy's own `js-yaml` and through `gray-matter`, which parses every essay's
frontmatter.

The exposure here is narrow — the only YAML this build parses is the seven
essays' own frontmatter, written in this repository — but the fix was a patch
release rather than a major, so there was no reason not to take it.
`npm audit fix` took the direct dependency to 4.3.2 and `gray-matter`'s nested
copy to 3.15.2, and the audit is at 0. Verified before and after: the build
writes the same 12 pages, all seven essays reach `_site`, and
`scripts/check.mjs` passes.

## The home page opens with one sentence, one bar and two ruled lists

Since November 2026 the title block of `index.html` holds, in order: the title,
the subtitle, the author, one sentence saying what the book is, a full-width bar
to the book's page at Routledge, a ruled list of the page's sections, and the
cover beside a labelled list of the book's facts (format, extent, ISBN,
publisher, publication, pre-orders). The facts are typed by hand and repeat the
Publication details section lower down, so change both together. Each row of the
essay index carries the first sentence of that essay's own `dek`, and
`scripts/check.mjs` fails if the line is not the start of the dek. The
Complementary resources section is a band of large links (`.explore`).

Below 700px the cover sits beside the contents list (`.thebook` is
`display:contents` there, so the cover and the facts are grid items of
`.tb-cols`). Measured at 390x844 on 20 November 2026: the whole cover and all
fourteen contents links are on the first screen, and the theme control ends
18px above the title. A longer sentence or a taller bar pushes the cover down:
measure after changing either.

## A merge builds the site and does not publish it

whatcounts.in is served by Netlify (site `measurement-trap`), and auto-publishing
is locked. Every merge to `main` builds a deploy and marks it `locked: true`.
Nothing goes live until somebody publishes it. On 2 November 2026 two changes
were merged, every GitHub check passed, and the live page stayed on the old copy
for ten minutes until the publish workflow was run. The first change had only gone
live because that workflow was run by hand from the owner's account; it was not
automatic.

To publish, run "Publish locked sites" (`publish-locked.yml`) in
`Varnasr/Democracy-by-Design` by hand, with the input `site` set to
`measurement-trap`. Leaving `site` blank publishes every locked site on the
Netlify team, which is not wanted. The same workflow also runs by itself at
20:00 IST, so an unpublished change goes out then at the latest. A publish costs
Netlify credits, so batch changes into one merge and one publish.

The owner said on 2 November 2026 that Claude may run that workflow itself. The
permission has these limits: only after the owner has asked for a change to be
merged and made live, only for `measurement-trap`, and followed by a check of the
live page. It covers no other site and no other use of the workflow.

To check that a change is live, fetch https://whatcounts.in/ with a throwaway
query string and look for something the change added. Netlify's `get-project`
reports the current production deploy, and a deploy that is built but not
published shows `locked: true` with no `published_at`.

The `deploy` job in `ci.yml` publishes a GitHub Pages copy. It succeeds whether or
not Netlify has published, so a green `deploy` check says nothing about whatcounts.in.

## Watch out for

- **The charts are hand-written SVG inside the markdown**, with their numbers
  written as coordinates. There is no data file behind them, so a figure in the
  prose and the shape of the chart beside it can disagree with nothing to catch
  it. Check both when editing either.
- **`chronology.csv` has quoted fields containing commas.** Parse it, do not
  split on commas.

## The Eleventy dependency tree, and what Eleventy did about js-yaml

`npm audit` reported 11 advisories on 19 October 2026, 6 of them high: three in
`brace-expansion`, one in `braces` reached through `chokidar`, one in
`markdown-it`'s linkify path and one in `sprintf-js`, with `@11ty/eleventy`,
`@11ty/eleventy-dev-server` and `nunjucks` listed for depending on them. Every
one is a denial of service that needs hostile input, and the only input this
build parses is the seven essays in this repository, so the exposure was the
same as the js-yaml advisory above: narrow.

`npm audit fix` cleared all 11 without touching `package.json`. Eleventy went
3.1.6 to 3.1.7, and the interesting part is what it did with gray-matter. The
lockfile now reads `gray-matter: npm:@11ty/gray-matter@^1.0.0`, an alias to
Eleventy's own fork, so `gray-matter 4.0.3` leaves and with it `js-yaml 3.15.2`,
`argparse 1.0.10`, `esprima` and `sprintf-js`. **The 1.0.0 is the fork's own
numbering, not a downgrade**: `npm view gray-matter time` dates the unforked
1.0.0 to 2014, and the `resolved` URL in the lockfile is
`registry.npmjs.org/@11ty/gray-matter/...`. Check the alias before reading that
number as a regression. `chokidar` went 3.6.0 to 4.0.3, which drops `braces`,
`anymatch`, `fill-range` and nine more, 16 packages removed in all.

Verified by building before and after on the same machine: `_site` is
byte-identical, 36 files, and `scripts/check.mjs` passes both times.
