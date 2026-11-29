# Chemometrics Level 10 — Design of Experiments I

Local authoring draft based on Chemometrics commit
[f2266684](https://github.com/GeRe87/project-chemie-digital/commit/f22666841b460bc990aa2c7bd9f91bbc30fe82cf).
The learning path is assigned to a local offering. The extraction case is
synthetic. Recoveries are percentages and effects are in percentage points.

## Open locally

From the checkout root, use the regular Node and Python environments.
Run `npm ci` on a new checkout, then generate the local preview in PowerShell.

~~~powershell
$pcd = 'https://w3id.org/project-chemie-digital'
python apps/pitch/scripts/generate-authoring-preview.py --offering-id "$pcd/resource/l10-offering-local" --placement-id "$pcd/resource/l10-placement-local" --unit-id "$pcd/resource/l10-unit" --path-id "$pcd/resource/l10-path" --path-graph-id "$pcd/graph/paths/level10-doe-i" --output-stem authoring-level10-doe-i --styled-static
npm --workspace @project-chemie-digital/pitch exec -- vite --host 127.0.0.1 --port 5310 --strictPort
~~~

Open the [presentation](http://127.0.0.1:5310/authoring.html?preview=authoring-level10-doe-i)
or its [static version](http://127.0.0.1:5310/authoring-level10-doe-i-static.html).
The document control in the presentation opens the thematic script. Arrow keys
advance and reverse the authored stages. In the interaction diagram, the
keyboard-operable slider changes only the interaction coefficient. Reset
restores the fitted case. The adjoining comparison uses fixed, matched scales.

Build the script PDF from the same generated selection with LuaLaTeX installed.

~~~powershell
npm run script:pdf -- --runtime apps/pitch/public/authoring-level10-doe-i-runtime.json --out-dir .local/level10-pdf
~~~

The output manifest identifies the PDF and LaTeX bundle. The 40 authored scenes
and seven script sections come from the six Level 10 TriG files. All original
diagrams are in `apps/pitch/public/chemometrics/level10/`. Equations, legends,
provenance and references are bound through the semantic graph.

## Suggested 90-minute sequence

| Time | Scenes | Demonstration |
| --- | --- | --- |
| 0–12 min | 1–6 | Define the independently extracted aliquot and the two controls. Recover the missing high–high corner from the factorial plan and compare it with the additive extrapolation. |
| 12–25 min | 7–10 | Cross both levels, add a third factor and use the same labels in standard and seeded execution order. |
| 25–45 min | 11–18 | Build the coding, product column and orthogonal cross-products before fitting and checking residuals on the original 12 observations. |
| 45–60 min | 19–24 | Compare an average effect with changes at fixed settings. Vary the interaction in the diagram and interpret the two simple slopes. |
| 60–76 min | 25–31 | Contrast a saturated fit and independent replication. Reuse standard errors and t and F tests. |
| 76–82 min | 32–34 | Read individual effect intervals against an illustrative ±5 pp margin. |
| 82–90 min | 35–40 | Compare the rank of the corner, centre and three-level plans. Distinguish interaction from curvature. |

For a shorter class, the detailed comparison of the one- and two-term
restrictions and the comparison of η² denominators can be continued in the
script. The two settings of the interaction illustration are model predictions.
They leave the original observations and all inferential results unchanged.

## Numerical and source checks

From the checkout root, run `python scripts/check_level10_doe.py` with NumPy
and SciPy installed alongside the project`s RDFLib. It reads the owned RDF
observations, independently solves least squares by SVD, and reconstructs
the contrasts, intervals, nested fits and ranks.

- The cell fits are 56%, 62%, 48% and 74%. The three observations per cell
  give fitted coefficients (60, 8, 1, 5), SSE 72 pp² and MSE 9 pp² on 8 df.
- The balanced contrasts for A, B and AB are +16, +2 and +10 pp. The simple B
  changes are −8 and +12 pp. Their pointwise 95% intervals are approximately
  [−13.65, −2.35] and [6.35, 17.65] pp.
- The additive, A-only and common-mean reduced models give F = 33.33, 17.33
  and 40 respectively, against the same full model. The additive comparison
  equals the square of the full-model t statistic for AB.
- The second-order model ranks are 4 at the corners, 5 with the common
  centre, and 6 at the full three-level grid. The four-run saturated fit
  has zero residual degrees of freedom.

The deck and script link the handbook sections at the relevant arguments.
See [two-level full factorial designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3331.htm),
[interaction plots](https://itl.nist.gov/div898/handbook/pri/section6/pri613.htm),
[centre points](https://www.itl.nist.gov/div898/handbook/pri/section3/pri337.htm),
[three-level designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri339.htm)
and [the general linear F test](https://online.stat.psu.edu/stat501/Lesson06).
