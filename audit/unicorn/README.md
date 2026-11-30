# eslint-plugin-unicorn audit records

One JSON file per audited `eslint-plugin-unicorn` version, with one row per rule in that version's enabled `recommended` set. These files are not published to npm.

| Field                                | Meaning                                                                                                                                                                                                   |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unicornVersion`, `auditedAt`        | The audited release and the audit date                                                                                                                                                                    |
| `supported`                          | Whether the shipped `unicorn-ssjs` override must still protect this version                                                                                                                               |
| `rules[].verdict`                    | `off` (in `unicornSsjsOffRules`) or `active`                                                                                                                                                              |
| `rules[].change`                     | Change from the previous audit: `baseline`, `unchanged`, `changed-safe`, `changed-worse`, `unchanged-unsafe` (unsafe output already present in the previous version), `new`, `carried-over` (already off) |
| `rules[].group`                      | For `off` rows: `A` (APIs / runtime semantics / diagnostics) or `B` (ES2015+ syntax)                                                                                                                      |
| `rules[].reason`, `rules[].evidence` | Why, and what established it                                                                                                                                                                              |
| `rules[].laterFinding`               | Set on an older version's row when a later audit found the same behaviour unsafe; its `verdict` is then `off` and `originalVerdict` keeps the verdict recorded at audit time                              |

`tests/unicorn-audit-database.test.js` enforces:

- the installed unicorn version has a file listing exactly its recommended rules;
- `unicornSsjsOffRules` equals the union of the `off` rows of every `supported` file;
- every overridden rule exists in at least one supported version;
- the installed version has a probe manifest, and every sample in it has a live SSJS result (see `probes/README.md`).

## Next unicorn bump

1. Add `<new version>.json` with a row for every recommended rule of the new version, compared with the latest file here.
2. Update `unicornSsjsOffRules` and `unicornSsjsActiveRules` in `src/index.js`, the witnesses in `tests/unicorn-protection.test.js` / `tests/unicorn-hazards.test.js` and `docs/unicorn-compatibility.md`.
3. Probe the new and changed rule samples as described in `probes/README.md`; samples unchanged since an earlier version keep their results. Use any `differs` / `throws` verdict of an `active` rule's fix output as input for step 1.
4. Raise the ceiling of the `eslint-plugin-unicorn` peer range in `package.json` to exactly the new version (patches included); `tests/unicorn-function.test.js` checks it.
5. Set `supported: false` on a version only when the override no longer needs to protect projects that use it.
