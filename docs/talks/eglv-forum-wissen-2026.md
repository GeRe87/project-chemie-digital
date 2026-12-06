# EGLV Forum Wissen, 27. November 2026

Canonical entry: `ontology/dataset/talks-eglv-forum-wissen-2026.trig`. The teaching path contains 32 timed scenes. Headers, ordered path, references and speaker notes are authored as RDF. The graphical slide bodies are SVG media with accessible summaries in the MediaAsset resources.

An opt-in SVG URI `?stages=N` supplies the number of additional Reveal clicks. Its initial view has no fragment. Named SVG views `#stage-1` through `#stage-N` select each additional frame. The shared presentation step runtime advances and reverses the stages. With `&mode=layers`, stage zero remains mounted and each named view adds a transparent overlay. The river flow continues through the sampling, laboratory and LC-HRMS steps, and a new overlay animates when added. The graphic uses isolated images, including where an SVG view contains a formatted foreignObject. There is no script, iframe or dependency on the original standalone deck.

The talk uses Uni-Blau (`#004C93`) and the secondary palette from the UDE Markenhandbuch, page 9. The light and dark palettes keep the same chart color roles. Accessible shades are derived from the brand colors where a chart or text needs more contrast. Photos and logos keep their own colors. The talk opens without the decorative laboratory background by default.

From the Talks checkout:

```sh
npm ci
npm run build:talks
npm run check:talks-build
python -m http.server 5193 --bind 127.0.0.1 --directory dist/talks
```

Open the EGLV presentation in the Talks collection, or use `?level=ex%3Apath-talk-eglv-forum-wissen-2026--scene-document&theme=light&background=none`. The individual SVG views retain the selected visual state. Some time-based movements may restart when the image moves to a new view.

The presentation includes contributor credits and identifies the preliminary peak-classification results. The closing sequence is the takeaway slide, publications and software, the NTS guideline and acknowledgments.

The processing example reads an original Warburg positive-MS1 profile mzML. The local qAlgorithms CLI used `--printbins --printfeatures --benchmark-mode --peak-model MODEL` at revision `9c88a8deba35aede0f4c26f80533295118af201b`. Counts in the Binning card are unique `cenID` values in the bin CSV. Feature counts are rows in the feature CSV, including explicitly flagged unresolved descriptions. The raw file and detailed peak outputs are kept outside the presentation.

After the comparison by Hohrenk et al., a schematic contrasts the same m/z gap under two levels of uncertainty. The next two qAlgorithms scenes introduce the estimation cascade and illustrate running regression and the order-statistic gap test. The following peak-area example focuses on the uncertainty of the chromatographic fit.

The methods slide starts with an illustrative LC–ESI–MS acquisition. The spectral sticks and the retention-time plot use the same simulated centroids. Six chromatographic peaks with different heights, widths and asymmetries traverse the column and feed 96 consecutive spectra per 12-second loop without empty scans. Thirteen scans show coelution. The adjacent plot carries the same centroids across the loop in a rolling retention-time window. The m/z zoom focuses on two of those traces. A separate qBinning example uses 10,000 seeded normal draws per group size to illustrate a 95th-percentile decision rule. The qAlgorithms threshold calibration uses the 99th percentile of maximum adjacent gaps under the normal model. The subsequent running-regression animation reuses the Environmental Health slide 6 illustrative ion trace and local fits.

The illustrative feature table uses fictional results and field groups from the qAlgorithms feature export.

After the data-processing block and the qAlgorithms outlook, the applications divider introduces the four-part industrial-park case. The sampling scheme, approximate seven-day profiles and simplified network are based on Figures 1, 4 and 5 of Armin et al. (2025).

The correlation examples use intensity values digitized for the preceding slide. The larger staged view is a schematic selection redrawn from the published network. The treatment case uses schematics and reported results from Figures 1, 5 and 6 of Drees et al. (2026).

An outlook after the industrial-park case combines examples of time-profile classes with the previous network layout. The node classes shown are fictional.
