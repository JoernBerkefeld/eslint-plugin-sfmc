# eslint-plugin-unicorn audit records

One JSON file per audited `eslint-plugin-unicorn` version, with one row per current (not deprecated) rule of that version. Rows of rules outside its enabled `recommended` set have `recommended: false`. `recommendedCount` and `offCount` count the recommended rows only; `notRecommendedCount` counts the others, audited on `notRecommendedAuditedAt`. These files are not published to npm.

| Field                                | Meaning                                                                                                                                                                                                   |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unicornVersion`, `auditedAt`        | The audited release and the audit date                                                                                                                                                                    |
| `supported`                          | Whether the shipped `unicorn-ssjs` override must still protect this version                                                                                                                               |
| `rules[].verdict`                    | `off` (recommended ones are in `unicornSsjsOffRules`), `active`, or, only outside the recommended set, `not-applicable` (no JavaScript support in that version)                                                                                                                                                              |
| `rules[].change`                     | Change from the previous audit: `baseline`, `unchanged`, `changed-safe`, `changed-worse`, `unchanged-unsafe` (unsafe output already present in the previous version), `new`, `carried-over` (already off) |
| `rules[].group`                      | For `off` rows: `A` (APIs / runtime semantics / diagnostics) or `B` (ES2015+ syntax)                                                                                                                      |
| `rules[].reason`, `rules[].evidence` | Why, and what established it                                                                                                                                                                              |
| `rules[].laterFinding`               | Set when a later audit or check found the row's behaviour unsafe; its `verdict` is then `off` and `originalVerdict` keeps the verdict recorded at audit time                                            |

`tests/unicorn-audit-database.test.js` enforces:

- the installed unicorn version has a file listing exactly its current rules, with `recommended: false` on exactly those outside its recommended set;
- for the installed version, `not-applicable` marks exactly the rules outside the recommended set without JavaScript support;
- `unicornSsjsOffRules` equals the union of the recommended `off` rows of every `supported` file;
- every overridden rule exists in at least one supported version;
- the installed version has a probe manifest, and every sample in it has a live SSJS result (see `probes/README.md`).

## Next unicorn bump

1. Add `<new version>.json` with a row for every current rule of the new version, compared with the latest file here. Set `recommended: false` on rules outside its recommended set.
2. Update `unicornSsjsOffRules` and `unicornSsjsActiveRules` in `src/index.js`, the witnesses in `tests/unicorn-protection.test.js` / `tests/unicorn-hazards.test.js` and `docs/unicorn-compatibility.md`.
3. Probe the new and changed rule samples as described in `probes/README.md`; samples unchanged since an earlier version keep their results. Use any `differs` / `throws` verdict of an `active` rule's fix output as input for step 1.
4. Raise the ceiling of the `eslint-plugin-unicorn` peer range in `package.json` to exactly the new version (patches included); `tests/unicorn-function.test.js` checks it.
5. Set `supported: false` on a version only when the override no longer needs to protect projects that use it.
