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

## Lecture sequence

| Scenes | Focus |
| --- | --- |
| 1–7 | Define the response at a reactor and an ESI source. Use the reactor to see what one-factor-at-a-time trials can miss. |
| 8–10 | Build the design space, choose feasible ranges and move from corners to a two-level factorial table. |
| 11–14 | Fit four main effects. Compare residual degrees of freedom, discuss why corner runs cannot resolve quadratic terms, and use three centre repeats to separate pure error for a lack-of-fit test. |
| 15–17 | Inspect the residual pattern, test and simplify the interaction model, reconstruct the full run sheet and recap the experimental design workflow. |

The full-length English script follows the same topics in two sections. Its
figures use the same staged SVGs as the slides. Wide tables can be panned in
portrait while their slide-level explanation and references stay available.

## Data and verification

The active reactor example uses 16 independent corner runs and three
independent centre runs. All 19 responses are illustrative and are recorded
in the Level 10 data graph. The three centre runs estimate pure error as
1 squared percentage point on two degrees of freedom.

On all 19 runs the lack-of-fit p-values are about 0.031 for the additive
model, 0.940 with all six pairwise interactions, and 0.959 after retaining
only the X1 by X2 pair. The final coefficient of that pair is 4.875
percentage points per coded product unit. All four main effects remain.

Run `python scripts/check_level10_doe.py` with NumPy, SciPy and RDFLib to
check the active numerical example and the supplementary three-factor
worked example. The course build publishes Level 10 under Experimental Design
with its authored thumbnail and from the same semantic script selection.

[NIST full factorial designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3331.htm) ·
[NIST lack of fit](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd446.htm) ·
[Waters ESI source settings](https://support.waters.com/KB_Inst/Mass_Spectrometry/WKB267595_Xevo_TQ_Absolute_sensitivity_is_much_lower_than_expected)
