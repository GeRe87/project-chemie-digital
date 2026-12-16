export default {
  "slides": [
    {
      "title": "Hierarchical Cluster Analysis",
      "section": "Multivariate Statistics I",
      "visual": "cover",
      "body": "Chemometrics and Statistics\n22 December 2026",
      "legend": "",
      "notes": "0–2 min. Recall the experimental design lecture. There we set the conditions in advance. Here the instrument gives us measurements for samples whose grouping is unknown.",
      "source": "",
      "category": "cd:TitleSlide",
      "categoryLabel": "Title slide",
      "position": 1
    },
    {
      "title": "Which water samples would you group?",
      "section": "Opening",
      "visual": "water",
      "body": "Each point is a water sample. Each axis is a measured concentration.\nWhich two samples would you group first? What makes them similar?",
      "legend": "",
      "notes": "2–8 min. Give students a minute to choose a pair and explain it to a neighbour. Invite two different answers. The water data throughout the session are illustrative.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "position": 2
    },
    {
      "title": "A distance gives us a rule for comparing samples",
      "section": "Distances",
      "visual": "metrics",
      "body": "Start with A and B. Travel along the axes, or take the straight route.\nUse the controls to compare both distances for the same pair.",
      "legend": "",
      "notes": "8–11 min. Show both routes. Ask why the straight route is shorter here and when the two distances coincide.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "position": 3
    },
    {
      "title": "Manhattan distance adds the absolute differences",
      "section": "Distances",
      "visual": "manhattan",
      "body": "A = (0, 0), B = (4, 4)\n|4 − 0| + |4 − 0| = 8\nWhich is closer to A by this rule, B or C = (6, 0)?",
      "legend": "A, B and C denote sample points in a two-feature space. Each ordered pair gives the two feature values. Vertical bars mean absolute value. Coordinates are in illustrative feature units.",
      "notes": "11–15 min. Ask students to compute the distance from A to C before switching the selected pair. It is 6, so Manhattan places C closer.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "position": 4
    },
    {
      "title": "Euclidean distance measures the straight route",
      "section": "Distances",
      "visual": "euclidean",
      "body": "A = (0, 0), B = (4, 4)\n√(4² + 4²) = √32 ≈ 5.66\nFrom A to C the straight-line distance is 6. Which sample is closer now?",
      "legend": "A, B and C are sample points. The squared terms are the squared differences in the two feature coordinates. √ is the positive square root. Coordinates are in illustrative feature units.",
      "notes": "15–19 min. Ask students to predict whether the nearest neighbour changes before showing the distances. Use the same coordinates on both slides.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "position": 5
    },
    {
      "title": "Minkowski puts both rules on one scale",
      "section": "Distances",
      "visual": "minkowski",
      "body": "dₚ(x, y) = (Σᵢ |xᵢ − yᵢ|ᵖ)¹⁄ᵖ\nSet p = 1 for Manhattan and p = 2 for Euclidean. Try p = 3 and compare both neighbours of A.",
      "legend": "x and y are sample vectors. xᵢ and yᵢ are their values for feature i. Σᵢ sums over all features, vertical bars give absolute differences, and p ≥ 1 is the exponent. The outer power 1/p takes the p-th root. dₚ is the resulting distance in the illustrative feature units.",
      "notes": "19–22 min. Let students calculate or estimate p = 3. Discuss how larger p gives greater weight to the largest coordinate difference.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "position": 6
    },
    {
      "title": "Correlation compares the shape of two profiles",
      "section": "Distances",
      "visual": "profiles",
      "body": "Compare profiles A and B across four wavelength channels. B has twice A’s signal at every channel.\nPearson dissimilarity is 1 − r. A and B have r = 1, so their dissimilarity is zero. Compare A and C next.",
      "legend": "r is the Pearson correlation across corresponding channels. The maximum possible r is +1, the minimum is −1. 1 − r is unitless and is undefined for a constant profile. NIST Dataplot reports half of the dissimilarity used here. Both conventions rank the pairs in the same order. Signal is shown in arbitrary units.",
      "notes": "22–27 min. Discuss whether absolute signal or shape is relevant to the chemical question. C reverses A’s profile around a constant, so their correlation is −1 and the dissimilarity is 2. B and A are distinct in signal magnitude.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/pear_dis.htm",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "position": 7
    },
    {
      "title": "Scaling can change the closest pair",
      "section": "Distances",
      "visual": "scaling",
      "body": "Express the chloride values in mg/L, then in µg/L. The water samples are the same.\nCompare raw Euclidean distances with distances after standardising each feature.",
      "legend": "",
      "notes": "27–30 min. Use the buttons to compare the closest pair in each representation. Each axis is independently fitted to the display range. Read the stated nearest pair, since visual panel proportions do not define the metric. Discuss when a feature deserves more weight.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "position": 8
    },
    {
      "title": "Five samples give us a complete distance matrix",
      "section": "Agglomerative HCA",
      "visual": "start",
      "body": "Use one illustrative concentration to make every distance visible.\nEach sample starts in its own cluster. Which pair should we merge first?",
      "legend": "",
      "notes": "30–35 min. Have students compute distances A–C and D–E from the number line, then compare them to the table. The diagonal is omitted because a cluster is never merged with itself.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "position": 9
    },
    {
      "title": "The first merge introduces a new question",
      "section": "Agglomerative HCA",
      "visual": "first",
      "body": "A and B merge at distance 1.\nNow AB has two members. How far is the new cluster AB from C?",
      "legend": "",
      "notes": "35–40 min. Point to the joined labels, the highlighted candidate distances and the branch at height 1. Let pairs of students propose a rule before introducing the names.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "position": 10
    },
    {
      "title": "Linkage defines the distance between two clusters",
      "section": "Agglomerative HCA",
      "visual": "linkage",
      "body": "From AB to C, the sample distances are 4 and 3.\nSingle linkage uses the nearest pair and gives 3. Complete linkage uses the farthest pair and gives 4.\nApply the chosen rule to every pair of active clusters.",
      "legend": "",
      "notes": "40–45 min. Ask how the rule generalises when both clusters contain multiple samples. Use the selected row to compare both linkage distances.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "position": 11
    },
    {
      "title": "Build the dendrogram one merge at a time",
      "section": "Agglomerative HCA",
      "visual": "build",
      "body": "Predict the next merge from the highlighted minimum. Then advance one step.\nWatch the new row and column in the matrix and the branch at the same distance in the tree.",
      "legend": "",
      "notes": "45–54 min. Let the class call the next pair and its height for each step. Finish complete linkage, then reset and replay single linkage to compare the heights. Discuss why the vertical coordinate carries the merge information.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "position": 12
    },
    {
      "title": "Predict the last complete-linkage height",
      "section": "Agglomerative HCA",
      "visual": "last",
      "body": "The two clusters are ABC and DE.\nWhich pair of samples determines their complete-linkage distance? Commit to a height before revealing the merge.",
      "legend": "",
      "notes": "54–60 min. Give two minutes for a prediction. A and E are the farthest pair across the clusters, so the final height is 10. Ask why taking the closest endpoints would give 4 instead.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "position": 13
    },
    {
      "title": "A horizontal cut defines a partition",
      "section": "Read the dendrogram",
      "visual": "cut3",
      "body": "Cut at height 3. Trace each branch below the cut to its leaves.\nHow many groups are there? Which samples belong to each group?",
      "legend": "",
      "notes": "60–68 min. Before revealing the groups, use the tree to collect answers. The three groups are AB, C and DE. The cut is between merge heights 2 and 4.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "position": 14
    },
    {
      "title": "A higher cut keeps more merges",
      "section": "Read the dendrogram",
      "visual": "cut5",
      "body": "Move the cut from 3 to 5. Which groups join?\nCompare the two cuts and look for the interval over which the grouping stays the same.",
      "legend": "",
      "notes": "68–75 min. At height 5, the groups are ABC and DE. Move above and below the merge at 4. Dendrogram heights describe distances under the chosen linkage. They do not measure statistical significance.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "position": 15
    },
    {
      "title": "Read the tree by its branches",
      "section": "Read the dendrogram",
      "visual": "rotation",
      "body": "Rotate the tree around its root and compare the groups at the same cut.\nWhich features of the drawing change? Which merge heights and memberships stay the same?",
      "legend": "",
      "notes": "75–78 min. Rotate the left and right branches. Point to their changed display order and the unchanged hierarchy.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "position": 16
    },
    {
      "title": "With two features, each sample is a point",
      "section": "Transfer to multivariate data",
      "visual": "transfer",
      "body": "Return to the nitrate–chloride plot. The first merge uses the distance between two points in this feature space.\nAdvance the analysis and compare a two-group cut with the clusters in the scatterplot.",
      "legend": "",
      "notes": "78–87 min. Use the toggle to show standardised distances. Ask how a third feature would change the distance calculation and what would remain the same in the agglomeration. A high-dimensional distance matrix still has one row and column per sample.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "position": 17
    },
    {
      "title": "What choices shaped the clustering?",
      "section": "Before the break",
      "visual": "recap",
      "body": "Name one choice that changes the sample distances.\nName one choice that changes the merge order.\nName the choice that turns the tree into groups.",
      "legend": "",
      "notes": "87–90 min. Collect a scaling or distance example, a linkage example and a cut height. Keep the two-group HCA partition for the k-means comparison after the 15-minute break.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "position": 18
    }
  ],
  "water": [
    {
      "label": "A",
      "values": [
        4.0,
        28.0
      ]
    },
    {
      "label": "B",
      "values": [
        5.0,
        56.0
      ]
    },
    {
      "label": "C",
      "values": [
        6.0,
        38.0
      ]
    },
    {
      "label": "D",
      "values": [
        12.0,
        58.0
      ]
    },
    {
      "label": "E",
      "values": [
        14.0,
        70.0
      ]
    },
    {
      "label": "F",
      "values": [
        15.0,
        74.0
      ]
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
  ]
}
