# Level 11 · Design of Experiments II

The reactor study asks whether a smaller design can still answer the screening question.

## Opening sequence

| Scene | Learner action |
| --- | --- |
| Design of Experiments II | Recall the temperature–time interaction from DOE I. |
| Full DOE vs. Available Resources | Compare the full campaign with the available budget. |
| The full four-factor reactor plan | Inspect the complete ±1 table. Discuss what fewer runs could cost the model. |
| Can we predict at the low temperature? | Compare two predictions. Add the missing setting, then compare slope precision for two allocations. |
| Which factor changed the response? | Compare models that agree on measured settings but predict differently at a crossed setting. |
| Can we estimate the temperature effect precisely? | Compare joint and temperature-only fits, then trace the difference to the allocation. |
| Build an eight-run screening plan | Toggle rows and inspect the live design diagnostics. |
| Which eight runs solve the screening challenge? | Reveal a resolution IV fraction and discuss its interaction aliases. |

## Lecture outline

1. **Regular fractions.** Read identical columns in the run sheet. Extend the
   example to two-factor aliases and compare resolution III and IV. Use the
   complementary fraction to see what the additional runs buy.
2. **Screening with Plackett–Burman.** Treat the 12-run budget as a new screening decision when more factors are proposed.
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
