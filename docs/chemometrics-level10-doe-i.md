# Level 10 · Design of Experiments I

A process-first lecture about full factorial designs. The reactor and ESI-MS
schematics establish which inputs can be changed and why the response must be
defined before collecting data. The reactor drives the quantitative examples.
All values are synthetic local teaching data.

## Run the local authoring preview

From the checkout root, install the regular Node and Python prerequisites.
Run npm ci in a fresh checkout. Then generate the preview and start the local server.

~~~powershell
$pcd = 'https://w3id.org/project-chemie-digital'
python apps/pitch/scripts/generate-authoring-preview.py --offering-id "$pcd/resource/l10-offering-local" --placement-id "$pcd/resource/l10-placement-local" --unit-id "$pcd/resource/l10-unit" --path-id "$pcd/resource/l10-path" --path-graph-id "$pcd/graph/paths/level10-doe-i" --output-stem authoring-level10-doe-i --styled-static
npm --workspace @project-chemie-digital/pitch exec -- vite --host 127.0.0.1 --port 5311 --strictPort
~~~

[Presentation](http://127.0.0.1:5311/authoring.html?preview=authoring-level10-doe-i&view=deck&viewport=native-portrait) ·
[Static view](http://127.0.0.1:5311/authoring-level10-doe-i-static.html)

Arrow keys navigate the slides and their builds. The slides link formulas to
authored symbol legends. Build the PDF from the same selection with LuaLaTeX.

~~~powershell
npm run script:pdf -- --runtime apps/pitch/public/authoring-level10-doe-i-runtime.json --out-dir .local/reactor-pdf
~~~

## Visual sequence for a 90-minute lecture

| Scenes | Visual family | Learner decision |
| --- | --- | --- |
| 1–5 | Reactor with sample and before/after concentration, ESI source with S/N trace, common process diagram | Identify a controllable factor and an observable response. |
| 6–7 | Measurements on temperature axes, fitted line, residuals and slope walk | Describe what the line predicts at fixed time and pH. |
| 8–10 | Response surfaces, matched time slices, pH factor cube | Identify a change in slice slope and a fixed-pH section. |
| 11–14 | 5/25/125 grid, three preparations per condition, run budget and process map | Explain the cost of the grid and decide which model features matter. |
| 15–20 | Line support, additive plane, fourth corner, centre and replicated cube | Separate estimability, model checks and precision. Compare 375 with 27 and, separately at fixed pH, 75 with 15. |
| 21–25 | Aligned scales, point-to-row arrows, intercept and product columns, run timeline | Translate C3 into a model row and distinguish standard order from execution order. |
| 26–33 | Repeated response dots, signed sums, model prediction, linked residuals and centre checks, effect intervals | Fit and test on twelve corner observations, then decide whether the interaction stays. |
| 34–36 | Physical and coded scales, 7 K walk and three vertical prediction differences | State the predicted gain together with the time and pH. |
| 37–40 | Matched endpoints with bent interiors, centre and full 3² model matrices, return to both instruments | Choose enough levels and independent runs to support the intended model. |

The slide layout follows Level 8's regression-plane view for coupled perspectives
and Level 9's staged measurement and residual figures. It retains the shared
title hierarchy, colour-coded SVGs, source footer, formula-and-symbol view,
semantic scene order and script export. Stages reveal new marks, coordinates,
predictions or matrix columns in-place. Wide matrix and process views also have
a static reading view.

## Numerical verification

Run python scripts/check_level10_doe.py with NumPy, SciPy and RDFLib. It starts
from the authored dataset, solves least squares independently, checks the
fitted tests and seven-kelvin predictions, and reads the rendered curvature
matrix entries before checking their ranks.

- The corner fit uses twelve observations. Coefficients in model order are
  (60, 8, 10, 4), with SSE 72 pp² and MSE 9 pp² on eight residual df.
- The three independent centre checks have reductions 57%, 60% and 63%.
  They test the centre prediction of 60% separately from the corner fit.
- At pH 7, a move from 30 to 37 °C changes predicted reduction by 2.8, 5.6
  and 8.4 pp at 10, 20 and 30 min respectively.
- The six-column second-order designs at the corners, with the common centre,
  and with all nine combinations have ranks 4, 5 and 6.

[NIST full factorial designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3331.htm) ·
[NIST factor coding](https://www.itl.nist.gov/div898/handbook/pri/section3/pri32.htm) ·
[Waters ESI source settings](https://support.waters.com/KB_Inst/Mass_Spectrometry/WKB267595_Xevo_TQ_Absolute_sensitivity_is_much_lower_than_expected)
