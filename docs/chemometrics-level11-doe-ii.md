# Level 11 · Design of Experiments II

The reactor from DOE I provides a continuous example. Keep the response as the
percentage reduction in target-analyte concentration. In DOE II the number of
candidate settings grows while the available run budget shrinks.

## Opening sequence

| Scene | Learner action |
| --- | --- |
| Design of Experiments II | Recall what the temperature–time interaction changed in DOE I. |
| Can we screen seven reactor factors in 12 runs? | Predict the full plan, then watch the run grid grow from 16 to 32 to 128. |
| How can we choose half the runs on purpose? | Choose D for an example row before revealing the eight retained runs. |
| Which effect did the half fraction measure? | Move the slider. The hypothetical temperature and interaction contributions change while their sum stays eight percentage points. |

## Lecture outline

1. **Regular fractions.** Read identical columns in the run sheet. Extend the
   example to two-factor aliases and compare resolution III and IV. Use the
   complementary fraction to see what the additional runs buy.
2. **Screening with Plackett–Burman.** Return to the reactor's 12-run budget.
   Compare the run sheet with a regular fraction. Interpret the large
   contrasts as screening leads and design a confirmation. Introduce Lenth's
   method only after the class can explain why the saturated fit has no
   ordinary residual MSE.
3. **From screening to curvature.** Compare centre and corner responses.
   A centre comparison detects aggregate curvature. Additional levels
   identify separate quadratic terms.
4. **Response surfaces and confirmation.** Animate the Box–Behnken points
   one pair of factors at a time. Compare with a central composite design,
   use an interactive slice or contour to choose a predicted setting and
   plan independent confirmation runs.

## Local preview

Run from the checkout root after npm ci.

~~~powershell
$pcd = 'https://w3id.org/project-chemie-digital'
python apps/pitch/scripts/generate-authoring-preview.py --offering-id "$pcd/resource/l11-offering-local" --placement-id "$pcd/resource/l11-placement-local" --unit-id "$pcd/resource/l11-unit" --path-id "$pcd/resource/l11-path" --path-graph-id "$pcd/graph/paths/level11-doe-ii" --output-stem authoring-level11-doe-ii --styled-static
npm --workspace @project-chemie-digital/pitch exec -- vite --host 127.0.0.1 --port 5328 --strictPort
~~~

[Interactive preview](http://127.0.0.1:5328/authoring.html?preview=authoring-level11-doe-ii&view=deck&viewport=native-portrait) · [Static preview](http://127.0.0.1:5328/authoring-level11-doe-ii-static.html)
