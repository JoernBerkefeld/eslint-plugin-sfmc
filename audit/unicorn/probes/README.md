# Live probes of the unicorn rule samples

What the code each `eslint-plugin-unicorn` rule steers towards does in SFMC SSJS, measured on an Engagement CloudPage. These files are not published to npm.

## Files

| File                       | Content                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `records.json`             | One record per distinct sample, keyed by the sha256 of its normalized code; `referenceEngine` and `serializer` at the top      |
| `manifest-<version>.json`  | Per rule of that unicorn version: its ✅ sample ids (`docsPass`) and its fixes (`input` → `outputs`); `note` when it has none |
| `adaptations.json`         | Hand-written ES5 fixtures (`fixtures`) placed before a sample that cannot run as written, or `skip` with the reason          |

## Samples

| `kinds`             | Source                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `docs-pass`         | A ✅ example in `docs/rules/<rule>.md` at the unicorn tag                                                                   |
| `fix-input`         | A ❌ example that is ES5 as written or after `const`/`let` → `var`; the input of the next two                               |
| `fix-output`        | What the installed rule's `--fix` writes for that input (SSJS language options)                                            |
| `suggestion-output` | What applying one of the rule's suggestions writes                                                                          |

`sourceVersion` is the unicorn version the sample first came from; `seenIn` lists every audited version that still contains it.

## Record fields

| Field                       | Meaning                                                                                                                            |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `code`                      | The sample as written                                                                                                              |
| `es5`                       | Whether it parses as ES5                                                                                                           |
| `downlevel`                 | The sample with `const`/`let` → `var`, when only that keeps it from being ES5; probed as a second variant                          |
| `fixtures`, `adapted`       | Hand-written fixtures run in front of the sample; other free identifiers get automatic seeds chosen by name and use                |
| `referenceNote`             | Why Node cannot serve as reference for this sample (the `skip` reason)                                                             |
| `fixturesVersion`           | Hash of the serializer and the seed rules; a change clears the live results (the runner is versioned as `runnerVersion` at the top, since its changes only contain failures) |
| `runHash.a/d`               | Hash of the code, seeds and read names a variant runs with; a result is kept only while it matches, and `ingest.mjs` rejects responses for another hash |
| `node.asWritten/downlevel`  | Node's result: the serialized values of the sample's own names and seeds, or the error                                             |
| `ssjs.a/d.preCore/core115`  | The SSJS result before Core loading and with Core 1.1.5, with the evidence file                                                    |
| `verdict.asWritten/downlevel` | `same`, `differs` (both ran, different values), `throws` (only SSJS threw), `syntax` (not ES5 and SSJS rejected it), `both-throw`, `ssjs-only`, `not-run` (Node timed out); `preCore:…,core115:…` when the contexts disagree |

Each sample runs through `eval` inside its own function, with a try/catch inside the evaluated source and a one-pass loop around the `eval`, so one failing sample cannot affect the others. The loop is needed because in SSJS a `break` in a `switch` also ends the nearest enclosing loop; such a sample is reported as `BreakLeak`. Both engines print values with the same ES3 serializer.

## Next unicorn bump

1. Clone the unicorn repo at the new tag into an empty scratch folder (data only).
2. `node scripts/unicorn-probe/prepare.mjs <checkout>`: writes `manifest-<version>.json` and adds new samples; existing ones only get the new version in `seenIn` and keep their live results. With `ADAPT_OUT=<file>` it lists the samples that need fixtures; check those with `scripts/unicorn-probe/check-fixtures.mjs` and add them to `adaptations.json`, then run `prepare.mjs` again.
3. `node scripts/unicorn-probe/build-page.mjs <outDir>` writes pages for the runs without a result. Publish each through the probe CloudPage (before Core loading and with Core 1.1.5), following the live-write forensics steps, and keep the responses as evidence.
4. `node scripts/unicorn-probe/ingest.mjs <evidence-dir> <responses…>` stores the results and sets the verdicts.

`tests/unicorn-audit-database.test.js` fails until the installed version has a manifest and every sample in it has a live result.
