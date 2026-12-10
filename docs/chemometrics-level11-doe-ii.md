# Level 11 · Design of Experiments II

The reactor study asks whether a smaller design can still answer the screening question.

## Opening sequence

| Scene | Learner action |
| --- | --- |
| Design of Experiments II | Recall the temperature–time interaction from DOE I. |
| Full DOE vs. Available Resources | Compare the full campaign with the available budget. |
| The full four-factor reactor plan | Inspect the complete ±1 table. Discuss what fewer runs could cost the model. |
| What changes when we flip a temperature setting? | Flip temperature in selected rows, replace their measurements and refit. Compare the precision of the estimated temperature effect across plans. |
| What makes a useful design matrix? | Recall the two regression requirements from DOE I and add balance around the factor range midpoint. |
| Can balanced columns still move together? | Change the pairing of A and B while retaining their balance. Compare coefficient estimates and check orthogonality. |
| Four checks for a design matrix | Revisit the illustrated checklist and add pairwise orthogonality. |
| Can we keep just eight runs? | Select runs from the full plan and track column sums and pairwise product sums. |
| What do we give up when we keep eight runs? | Build one half fraction using D = ABC and see which effect columns coincide. |
| From full factorial to fractional factorial | Summarize run counts, balance and pairwise orthogonality. |
| How does the 5−1 plan work? | Transfer the half fraction and read resolution V from its defining word. |
| What changes in the 5−2 plan? | Apply two selection rules, combine defining words and interpret resolution III. |

## Local preview

Run from the checkout root after npm ci.

~~~powershell
$pcd = 'https://w3id.org/project-chemie-digital'
python apps/pitch/scripts/generate-authoring-preview.py --offering-id "$pcd/resource/l11-offering-local" --placement-id "$pcd/resource/l11-placement-local" --unit-id "$pcd/resource/l11-unit" --path-id "$pcd/resource/l11-path" --path-graph-id "$pcd/graph/paths/level11-doe-ii" --output-stem authoring-level11-doe-ii --styled-static
npm --workspace @project-chemie-digital/pitch exec -- vite --host 127.0.0.1 --port 5328 --strictPort
~~~

[Interactive preview](http://127.0.0.1:5328/authoring.html?preview=authoring-level11-doe-ii&view=deck&viewport=native-portrait) · [Static preview](http://127.0.0.1:5328/authoring-level11-doe-ii-static.html)
