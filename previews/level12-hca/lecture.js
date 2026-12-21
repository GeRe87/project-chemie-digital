export default {
  "slides": [
    {
      "title": "Hierarchical Cluster Analysis",
      "section": "Multivariate Statistics I",
      "visual": "cover",
      "body": "Chemometrics and Statistics\n22 December 2026",
      "notes": "0–2 min. Recall the experimental design lecture. There we set the conditions in advance. Here the instrument gives us measurements for samples whose grouping is unknown.",
      "source": "",
      "category": "cd:TitleSlide",
      "categoryLabel": "Title slide",
      "route": "1",
      "position": 1
    },
    {
      "title": "Nitrate first. Can you spot groups?",
      "section": "Water samples",
      "visual": "nitrate",
      "body": "Our task is to use cluster analysis to group ten water samples by similarity.\nStart with nitrate alone. Where do you see gaps between values?",
      "notes": "2–5 min. Show the table without site labels. Ask students to suggest three bands. These are illustrated data. Reveal the independently defined sites on the next slide.",
      "source": "",
      "illustration": {
        "file": "river-sample.svg",
        "alt": "A capped bottle beside a river illustrates collecting a water sample for nitrate analysis."
      },
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "variables",
      "position": 2
    },
    {
      "title": "Can we use the tests we already know?",
      "section": "Recall t-tests and ANOVA",
      "visual": "anova",
      "body": "A t-test can compare two site means. Here we have three sampling sites defined before measuring nitrate.\nA one-way ANOVA tests whether at least one of the three site means differs.",
      "notes": "5–9 min. The sites are known beforehand and each row is an independent sample. Under the usual ANOVA assumptions, the large F and small p reject equal site means. Reveal the site memberships from the table row ranges.",
      "source": "https://www.itl.nist.gov/div898/handbook/ppc/section2/ppc231.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "anova",
      "position": 3
    },
    {
      "title": "Which nitrate means differ?",
      "section": "Recall t-tests and ANOVA",
      "visual": "tukey",
      "body": "Tukey–Kramer compares all three pairs of sites. Each simultaneous 95% interval stays clear of zero.\nAll three site means differ. Our next task is to find similar samples without supplying site labels.",
      "notes": "9–12 min. Remind students that ANOVA and Tukey test predefined groups. Inspect the zero line. Contrast testing site means with discovering groups.",
      "source": "https://itl.nist.gov/div898/handbook/prc/section4/prc471.htm",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "tukey",
      "position": 4
    },
    {
      "title": "The same samples now have seven measurements",
      "section": "From one variable to many",
      "visual": "seven-features",
      "body": "We measured nitrate in ten water samples. One variable per sample makes this a univariate data set.\nANOVA compared the mean nitrate concentrations at three known sites. Can we group the samples without the site labels?",
      "notes": "12–16 min. Expand the table from one to seven measurements. Show that samples can agree in nitrate but differ in another variable. Explain that jointly testing predefined groups is a different question from discovering groups.",
      "source": "",
      "nextBody": "We now have seven measurements for each of the same ten samples. The data are multivariate.\nSeven separate ANOVAs would still need group labels. How can we measure similarity across all seven variables?",
      "illustration": {
        "file": "water-analysis.svg",
        "alt": "Sample tubes and an instrument illustrate several measurements from the same water sample."
      },
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "seven-features",
      "position": 5
    },
    {
      "title": "How do we compare two samples on several variables?",
      "section": "From samples to distances",
      "visual": "water",
      "body": "Each point represents one sample. Read nitrate across the plot and chloride up the plot.\nCompare B with A, C and D. Which samples are closest to B on each axis?",
      "notes": "16–18 min. Project the same ten samples onto two variables. Focus attention on B relative to A, C and D.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "2",
      "position": 6
    },
    {
      "title": "How can distance describe similarity?",
      "section": "From samples to distances",
      "visual": "similarity",
      "body": "A smaller distance means greater similarity. On nitrate alone, A and C tie as B’s nearest neighbours.\nInclude chloride and D is closest to B. The straight line combines both gaps into one distance.",
      "notes": "18–21 min. Ask why A and C tie on nitrate alone and why D is closest when both features enter the straight-line distance. The rank describes closeness under this choice of variables, units and distance. Introduce distance rules next.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "similarity",
      "position": 7
    },
    {
      "title": "A distance gives us a rule for comparing samples",
      "section": "Distances",
      "visual": "metrics",
      "body": "Start with A and B. Travel along the axes, or take the straight route.\nUse the controls to compare both distances for the same pair.",
      "notes": "21–23 min. Show both routes. Ask why the straight route is shorter here and when the two distances coincide.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "3",
      "position": 8
    },
    {
      "title": "Manhattan distance adds the absolute differences",
      "section": "Distances",
      "visual": "manhattan",
      "body": "$A=(0,0)$ and $B=(4,4)$.\nWhich is closer to $A$ by this rule, $B$ or $C=(6,0)$?",
      "notes": "23–25 min. Ask students to compute the distance from A to C before switching the selected pair. It is 6, so Manhattan places C closer.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "formula": "\\lvert 4-0\\rvert + \\lvert 4-0\\rvert = 8",
      "legend": "A, B and C denote sample points in a two-feature space. Each ordered pair gives the two feature values. Vertical bars mean absolute value. Coordinates are in illustrative feature units.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "4",
      "position": 9
    },
    {
      "title": "Euclidean distance measures the straight route",
      "section": "Distances",
      "visual": "euclidean",
      "body": "$A=(0,0)$ and $B=(4,4)$.\nFrom $A$ to $C$ the straight-line distance is $6$. Which sample is closer now?",
      "notes": "25–27 min. Ask students to predict whether the nearest neighbour changes before showing the distances. Use the same coordinates on both slides.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "formula": "\\sqrt{4^2+4^2}=\\sqrt{32}\\approx 5.66",
      "legend": "A, B and C are sample points. The squared terms are the squared differences in the two feature coordinates. √ is the positive square root. The approximation sign indicates rounding to two decimal places. Coordinates are in illustrative feature units.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "5",
      "position": 10
    },
    {
      "title": "Minkowski puts both rules on one scale",
      "section": "Distances",
      "visual": "minkowski",
      "body": "Set $p=1$ for Manhattan and $p=2$ for Euclidean. Try $p=3$ and compare both neighbours of $A$.",
      "notes": "27–29 min. Let students calculate or estimate p = 3. Discuss how larger p gives greater weight to the largest coordinate difference.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "formula": "d_p(x,y)=\\left(\\sum_i \\lvert x_i-y_i\\rvert^p\\right)^{1/p}",
      "legend": "x and y are sample vectors. xᵢ and yᵢ are their values for feature i. Σᵢ sums over all features, vertical bars give absolute differences, and p ≥ 1 is the exponent. The outer power 1/p takes the p-th root. dₚ is the resulting distance in the illustrative feature units.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "6",
      "position": 11
    },
    {
      "title": "Correlation compares the shape of two profiles",
      "section": "Distances",
      "visual": "profiles",
      "body": "Compare profiles $A$ and $B$ across four wavelength channels. $B$ has twice the signal of $A$ at every channel.\nFor $A$ and $B$, $r=1$ and $d=0$. Compare $A$ and $C$ next.",
      "notes": "29–32 min. Discuss whether absolute signal or shape is relevant to the chemical question. C reverses A’s profile around a constant, so their correlation is −1 and the dissimilarity is 2. B and A are distinct in signal magnitude.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/pear_dis.htm",
      "formula": "d=1-r",
      "legend": "$d$ is the Pearson dissimilarity. r is the Pearson correlation across corresponding channels. The maximum possible r is +1, the minimum is −1. 1 − r is unitless and is undefined for a constant profile. NIST Dataplot reports half of the dissimilarity used here. Both conventions rank the pairs in the same order. Signal is shown in arbitrary units.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "7",
      "position": 12
    },
    {
      "title": "Scaling can change the order of distances",
      "section": "Distances",
      "visual": "scaling",
      "body": "Which pair is closer, A–C or B–D? Change the chloride unit from mg/L to µg/L and compare the bars.\nNow standardise both variables. Which pair is closer now?",
      "notes": "32–35 min. B–D is closer than A–C with the raw values. Standardising both variables reverses that order. H–I remains the closest pair overall. Each axis fits the display independently, so read distances from the bars. Discuss when a feature deserves more weight.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "8",
      "position": 13
    },
    {
      "title": "One distance for every pair of samples",
      "section": "Distances",
      "visual": "distance-matrix",
      "body": "Place the same samples along the rows and columns. A cell gives the distance between its row sample and its column sample.\nRead B–D and D–B. They agree because distance is symmetric. Each sample has zero distance to itself.",
      "notes": "35–39 min. Use four of the ten water samples to show the distance matrix. Select a pair and connect its two mirrored positions. Then distinguish this pair-by-pair table from the original measurements.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "illustration": {
        "file": "sample-distance.svg",
        "alt": "A double-headed arrow connects two bottles. Either order describes the same sample pair."
      },
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "distance-matrix",
      "position": 14
    },
    {
      "title": "Data matrix. Samples by variables",
      "section": "Organising data",
      "visual": "sample-table",
      "body": "Put the original measurements in a data matrix. Each row describes one sample. Each column holds one measured variable.\nRead across a row to get its feature vector. In a distance matrix, both axes list samples instead.",
      "notes": "39–42 min. Locate sample B in the original matrix and contrast that row with B in the distance matrix.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "sample-table",
      "position": 15
    },
    {
      "title": "Data cube. Add a measurement round",
      "section": "Organising data",
      "visual": "data-cube",
      "body": "Repeat the same panel on the same samples. Each round gives a new sample-by-variable matrix.\nKeep the matrices as layers. Each value is indexed by sample, variable and round.",
      "notes": "42–44 min. Find the first nitrate reading for B in the second row of the first layer. Point to the three labelled layers and count 10 × 7 × 3. Only the first layer represents the measurements seen so far.",
      "source": "",
      "illustration": {
        "file": "measurement-cube.svg",
        "alt": "Three sample-by-variable matrices stack into a data cube with 10 samples, 7 variables and 3 measurement rounds."
      },
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "data-cube",
      "position": 16
    },
    {
      "title": "Data tensor. Keep the axes that describe the object",
      "section": "Organising data",
      "visual": "image-tensor",
      "body": "One RGB image is also a data cube. Three axes locate a value: row, column and colour channel.\nStack images of the same size and add an image axis. Now there are four axes. Tensor is the general term for arrays like these.",
      "notes": "44–46 min. Connect the image cube to the measurement cube. Select a pixel and follow it across channels. Explain that cube describes the three axes even when their lengths differ. Then return to data with one row per sample for the first clustering example.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "image-tensor",
      "position": 17
    },
    {
      "title": "Start HCA with five samples",
      "section": "Agglomerative HCA",
      "visual": "start",
      "body": "HCA starts from pairwise distances. Here we use five numbers from a separate example so we can check each step by hand. Each sample starts in its own cluster.\nFind the smallest off-diagonal distance. Which pair should we merge first?",
      "notes": "46–50 min. Use the number line to check distances before picking the first pair. The HCA display omits self-distances from the merge search.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "9",
      "position": 18
    },
    {
      "title": "The first merge introduces a new question",
      "section": "Agglomerative HCA",
      "visual": "first",
      "body": "A and B merge at distance 1.\nNow AB has two members. How far is the new cluster AB from C?",
      "notes": "50–53 min. Point to the joined labels, the highlighted candidate distances and the branch at height 1. Let pairs of students propose a rule before introducing the names.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "10",
      "position": 19
    },
    {
      "title": "Linkage defines the distance between two clusters",
      "section": "Agglomerative HCA",
      "visual": "linkage",
      "body": "From AB to C, the sample distances are 4 and 3.\nSingle linkage uses the nearest pair and gives 3. Complete linkage uses the farthest pair and gives 4.\nApply the chosen rule to every pair of active clusters.",
      "notes": "53–57 min. Ask how the rule generalises when both clusters contain multiple samples. Use the selected row to compare both linkage distances.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "11",
      "position": 20
    },
    {
      "title": "Build the dendrogram one merge at a time",
      "section": "Agglomerative HCA",
      "visual": "build",
      "body": "Predict the next merge from the highlighted minimum. Then advance one step.\nWatch the new row and column in the matrix and the branch at the same distance in the tree.",
      "notes": "57–66 min. Let the class call the next pair and its height for each step. Finish complete linkage, then reset and replay single linkage to compare the heights. Discuss why the vertical coordinate carries the merge information.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "12",
      "position": 21
    },
    {
      "title": "Predict the last complete-linkage height",
      "section": "Agglomerative HCA",
      "visual": "last",
      "body": "The two clusters are ABC and DE.\nWhich pair of samples determines their complete-linkage distance? Commit to a height before revealing the merge.",
      "notes": "66–71 min. Give two minutes for a prediction. A and E are the farthest pair across the clusters, so the final height is 10. Ask why taking the closest endpoints would give 4 instead.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "13",
      "position": 22
    },
    {
      "title": "A horizontal cut defines a partition",
      "section": "Read the dendrogram",
      "visual": "cut3",
      "body": "Cut at height 3. Trace each branch below the cut to its leaves.\nHow many groups are there? Which samples belong to each group?",
      "notes": "71–76 min. Before revealing the groups, use the tree to collect answers. The three groups are AB, C and DE. The cut is between merge heights 2 and 4.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "14",
      "position": 23
    },
    {
      "title": "A higher cut keeps more merges",
      "section": "Read the dendrogram",
      "visual": "cut5",
      "body": "Move the cut from 3 to 5. Which groups join?\nCompare the two cuts and look for the interval over which the grouping stays the same.",
      "notes": "76–81 min. At height 5, the groups are ABC and DE. Move above and below the merge at 4. Dendrogram heights describe distances under the chosen linkage. They do not measure statistical significance.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "15",
      "position": 24
    },
    {
      "title": "Read the tree by its branches",
      "section": "Read the dendrogram",
      "visual": "rotation",
      "body": "Rotate the tree around its root and compare the groups at the same cut.\nWhich features of the drawing change? Which merge heights and memberships stay the same?",
      "notes": "81–83 min. Rotate the left and right branches. Point to their changed display order and the unchanged hierarchy.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "16",
      "position": 25
    },
    {
      "title": "With two features, each sample is a point",
      "section": "Transfer to multivariate data",
      "visual": "transfer",
      "body": "Return to the nitrate–chloride plot. The first merge uses the distance between two points in this feature space.\nAdvance the analysis and compare a two-group cut with the clusters in the scatterplot.",
      "notes": "83–87 min. Use the toggle to show standardised distances. Ask how a third feature would change the distance calculation and what would remain the same in the agglomeration. A high-dimensional distance matrix still has one row and column per sample.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "17",
      "position": 26
    },
    {
      "title": "What choices shaped the clustering?",
      "section": "Before the break",
      "visual": "recap",
      "body": "Name one choice that changes the sample distances.\nName one choice that changes the merge order.\nName the choice that turns the tree into groups.",
      "notes": "87–90 min. Collect a scaling or distance example, a linkage example and a cut height. Keep the two-group HCA partition for the k-means comparison after the 15-minute break.",
      "source": "",
      "illustration": {
        "file": "clustering-recap.svg",
        "alt": "A measurement table leads to a symmetric pairwise distance matrix, then to a dendrogram with a horizontal cut."
      },
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "18",
      "position": 27
    }
  ],
  "water": [
    {
      "label": "A",
      "values": [
        4.0,
        20.0,
        16.0,
        0.08,
        132.0,
        7.4,
        0.7
      ],
      "site": "Upstream"
    },
    {
      "label": "B",
      "values": [
        5.0,
        44.0,
        18.0,
        0.09,
        151.0,
        7.35,
        0.8
      ],
      "site": "Upstream"
    },
    {
      "label": "C",
      "values": [
        6.0,
        29.0,
        17.0,
        0.1,
        143.0,
        7.42,
        0.9
      ],
      "site": "Upstream"
    },
    {
      "label": "D",
      "values": [
        12.0,
        46.0,
        26.0,
        0.17,
        204.0,
        7.18,
        1.3
      ],
      "site": "Midstream"
    },
    {
      "label": "E",
      "values": [
        13.0,
        52.0,
        30.0,
        0.19,
        220.0,
        7.12,
        1.6
      ],
      "site": "Midstream"
    },
    {
      "label": "F",
      "values": [
        14.0,
        48.0,
        28.0,
        0.21,
        213.0,
        7.2,
        1.5
      ],
      "site": "Midstream"
    },
    {
      "label": "G",
      "values": [
        22.0,
        68.0,
        34.0,
        0.31,
        295.0,
        6.99,
        2.4
      ],
      "site": "Downstream"
    },
    {
      "label": "H",
      "values": [
        23.0,
        74.0,
        37.0,
        0.34,
        315.0,
        6.93,
        2.8
      ],
      "site": "Downstream"
    },
    {
      "label": "I",
      "values": [
        24.0,
        72.0,
        35.0,
        0.37,
        308.0,
        7.02,
        2.7
      ],
      "site": "Downstream"
    },
    {
      "label": "J",
      "values": [
        25.0,
        78.0,
        39.0,
        0.33,
        329.0,
        6.95,
        3.0
      ],
      "site": "Downstream"
    }
  ],
  "line": [
    {
      "label": "A",
      "values": [
        0.0
      ]
    },
    {
      "label": "B",
      "values": [
        1.0
      ]
    },
    {
      "label": "C",
      "values": [
        4.0
      ]
    },
    {
      "label": "D",
      "values": [
        8.0
      ]
    },
    {
      "label": "E",
      "values": [
        10.0
      ]
    }
  ],
  "nitrateAnovaP": 3.910132091158217e-07,
  "nitrateTukey": [
    {
      "label": "Midstream − Upstream",
      "estimate": 8.0,
      "lower": 5.2734057755,
      "upper": 10.7265942245
    },
    {
      "label": "Downstream − Upstream",
      "estimate": 18.5,
      "lower": 15.9495046448,
      "upper": 21.0504953552
    },
    {
      "label": "Downstream − Midstream",
      "estimate": 10.5,
      "lower": 7.9495046448,
      "upper": 13.0504953552
    }
  ]
}
