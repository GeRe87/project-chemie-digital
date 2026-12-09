# Level 11 · Design of Experiments II

The reactor from DOE I provides a continuous example. Keep the response as the
percentage reduction in target-analyte concentration. In DOE II the number of
candidate settings grows while the available run budget shrinks.

## Opening sequence

| Scene | Learner action |
| --- | --- |
| Design of Experiments II | Recall what the temperature–time interaction changed in DOE I. |
| Nineteen runs for one reactor | Compare the €24,000 budget with 16 corner runs plus three independent centre runs at €2,000 and one reactor day each. |
| Which four corners would you keep? | Use three factors to draw the full design as a cube. Test a face, then keep alternating corners. Carry the idea to four or more factors in a design table. |
| What did the four runs actually tell us? | Move the slider to vary the hypothetical temperature and time–pH contributions to the same eight-point contrast. |
| Can the four-factor plan fit the budget? | Return to the reactor and compare an eight-corner half fraction plus three centres with the full campaign. |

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
