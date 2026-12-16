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
      "title": "What makes data multivariate?",
      "section": "From samples to data",
      "visual": "variables",
      "body": "A variable is a characteristic we measure on each object or sample. Here we measure concentrations in water samples.\nThe names count measured variables. Uni- means one. Multi- means several. With two measured variables, each sample has two coordinates.",
      "notes": "2–5 min. Start with nitrate on its own. Add chloride to the same samples. Ask whether collecting more water samples, while still measuring only nitrate, would make the data multivariate.",
      "source": "",
      "category": "cd:ChapterSlide",
      "categoryLabel": "Chapter slide",
      "route": "variables",
      "position": 2
    },
    {
      "title": "How do we arrange sample measurements?",
      "section": "From samples to data",
      "visual": "sample-table",
      "body": "When each variable gives one number per sample, put samples in rows and variables in columns. The sample ID labels the row.\nRead across a row to get the sample’s feature vector. The whole table of numbers is a matrix, a two-axis array.",
      "notes": "5–8 min. Read sample B as the pair (5, 56). Point out the two different meanings of dimension. The matrix has a sample axis and a feature axis. Each sample has two coordinates, or two feature dimensions.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "sample-table",
      "position": 3
    },
    {
      "title": "What if each observation is an image?",
      "section": "From samples to data",
      "visual": "image-tensor",
      "body": "A colour image has a grid of pixels. Each pixel stores three numbers for red, green and blue.\nTo locate a number, choose the row, column and channel. Keeping those three axes gives a tensor, a multidimensional array.\nA collection of same-size images adds an image axis.",
      "notes": "8–11 min. Choose a pixel and inspect its three values. Switch between the channel views and track the same position. An image collection with equal-sized images adds an image axis.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "image-tensor",
      "position": 4
    },
    {
      "title": "Which water samples would you group?",
      "section": "Opening",
      "visual": "water",
      "body": "Each point is a water sample. Each axis is a measured concentration.\nWhich two samples would you group first? What makes them similar?",
      "notes": "11–13 min. Give students a minute to choose a pair and explain it to a neighbour. Invite two different answers. The water data throughout the session are illustrative.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "2",
      "position": 5
    },
    {
      "title": "How can distance describe similarity?",
      "section": "From samples to distances",
      "visual": "similarity",
      "body": "Compare sample B with A, C and D. Start with nitrate, then include chloride.\nA distance combines differences across the selected variables into one number for each pair. A smaller distance means the pair is more similar under that rule.",
      "notes": "13–16 min. Ask why A and C tie on nitrate alone and why D is closest when both features enter the straight-line distance. The rank describes closeness under this choice of variables, units and distance. Introduce distance rules next.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "similarity",
      "position": 6
    },
    {
      "title": "A distance gives us a rule for comparing samples",
      "section": "Distances",
      "visual": "metrics",
      "body": "Start with A and B. Travel along the axes, or take the straight route.\nUse the controls to compare both distances for the same pair.",
      "notes": "16–18 min. Show both routes. Ask why the straight route is shorter here and when the two distances coincide.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "3",
      "position": 7
    },
    {
      "title": "Manhattan distance adds the absolute differences",
      "section": "Distances",
      "visual": "manhattan",
      "body": "$A=(0,0)$ and $B=(4,4)$.\nWhich is closer to $A$ by this rule, $B$ or $C=(6,0)$?",
      "notes": "18–21 min. Ask students to compute the distance from A to C before switching the selected pair. It is 6, so Manhattan places C closer.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "formula": "\\lvert 4-0\\rvert + \\lvert 4-0\\rvert = 8",
      "legend": "A, B and C denote sample points in a two-feature space. Each ordered pair gives the two feature values. Vertical bars mean absolute value. Coordinates are in illustrative feature units.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "4",
      "position": 8
    },
    {
      "title": "Euclidean distance measures the straight route",
      "section": "Distances",
      "visual": "euclidean",
      "body": "$A=(0,0)$ and $B=(4,4)$.\nFrom $A$ to $C$ the straight-line distance is $6$. Which sample is closer now?",
      "notes": "21–24 min. Ask students to predict whether the nearest neighbour changes before showing the distances. Use the same coordinates on both slides.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "formula": "\\sqrt{4^2+4^2}=\\sqrt{32}\\approx 5.66",
      "legend": "A, B and C are sample points. The squared terms are the squared differences in the two feature coordinates. √ is the positive square root. The approximation sign indicates rounding to two decimal places. Coordinates are in illustrative feature units.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "5",
      "position": 9
    },
    {
      "title": "Minkowski puts both rules on one scale",
      "section": "Distances",
      "visual": "minkowski",
      "body": "Set $p=1$ for Manhattan and $p=2$ for Euclidean. Try $p=3$ and compare both neighbours of $A$.",
      "notes": "24–26 min. Let students calculate or estimate p = 3. Discuss how larger p gives greater weight to the largest coordinate difference.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "formula": "d_p(x,y)=\\left(\\sum_i \\lvert x_i-y_i\\rvert^p\\right)^{1/p}",
      "legend": "x and y are sample vectors. xᵢ and yᵢ are their values for feature i. Σᵢ sums over all features, vertical bars give absolute differences, and p ≥ 1 is the exponent. The outer power 1/p takes the p-th root. dₚ is the resulting distance in the illustrative feature units.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "6",
      "position": 10
    },
    {
      "title": "Correlation compares the shape of two profiles",
      "section": "Distances",
      "visual": "profiles",
      "body": "Compare profiles $A$ and $B$ across four wavelength channels. $B$ has twice the signal of $A$ at every channel.\nFor $A$ and $B$, $r=1$ and $d=0$. Compare $A$ and $C$ next.",
      "notes": "26–28 min. Discuss whether absolute signal or shape is relevant to the chemical question. C reverses A’s profile around a constant, so their correlation is −1 and the dissimilarity is 2. B and A are distinct in signal magnitude.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/pear_dis.htm",
      "formula": "d=1-r",
      "legend": "$d$ is the Pearson dissimilarity. r is the Pearson correlation across corresponding channels. The maximum possible r is +1, the minimum is −1. 1 − r is unitless and is undefined for a constant profile. NIST Dataplot reports half of the dissimilarity used here. Both conventions rank the pairs in the same order. Signal is shown in arbitrary units.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "7",
      "position": 11
    },
    {
      "title": "Scaling can change the closest pair",
      "section": "Distances",
      "visual": "scaling",
      "body": "Express the chloride values in mg/L, then in µg/L. The water samples are the same.\nCompare raw Euclidean distances with distances after standardising each feature.",
      "notes": "28–30 min. Use the buttons to compare the closest pair in each representation. Each axis is independently fitted to the display range. Read the stated nearest pair, since visual panel proportions do not define the metric. Discuss when a feature deserves more weight.",
      "source": "",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "8",
      "position": 12
    },
    {
      "title": "Five samples give us a complete distance matrix",
      "section": "Agglomerative HCA",
      "visual": "start",
      "body": "Use one illustrative concentration to make every distance visible.\nEach sample starts in its own cluster. Which pair should we merge first?",
      "notes": "30–35 min. Have students compute distances A–C and D–E from the number line, then compare them to the table. The diagonal is omitted because a cluster is never merged with itself.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "9",
      "position": 13
    },
    {
      "title": "The first merge introduces a new question",
      "section": "Agglomerative HCA",
      "visual": "first",
      "body": "A and B merge at distance 1.\nNow AB has two members. How far is the new cluster AB from C?",
      "notes": "35–40 min. Point to the joined labels, the highlighted candidate distances and the branch at height 1. Let pairs of students propose a rule before introducing the names.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "10",
      "position": 14
    },
    {
      "title": "Linkage defines the distance between two clusters",
      "section": "Agglomerative HCA",
      "visual": "linkage",
      "body": "From AB to C, the sample distances are 4 and 3.\nSingle linkage uses the nearest pair and gives 3. Complete linkage uses the farthest pair and gives 4.\nApply the chosen rule to every pair of active clusters.",
      "notes": "40–45 min. Ask how the rule generalises when both clusters contain multiple samples. Use the selected row to compare both linkage distances.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "11",
      "position": 15
    },
    {
      "title": "Build the dendrogram one merge at a time",
      "section": "Agglomerative HCA",
      "visual": "build",
      "body": "Predict the next merge from the highlighted minimum. Then advance one step.\nWatch the new row and column in the matrix and the branch at the same distance in the tree.",
      "notes": "45–54 min. Let the class call the next pair and its height for each step. Finish complete linkage, then reset and replay single linkage to compare the heights. Discuss why the vertical coordinate carries the merge information.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "12",
      "position": 16
    },
    {
      "title": "Predict the last complete-linkage height",
      "section": "Agglomerative HCA",
      "visual": "last",
      "body": "The two clusters are ABC and DE.\nWhich pair of samples determines their complete-linkage distance? Commit to a height before revealing the merge.",
      "notes": "54–60 min. Give two minutes for a prediction. A and E are the farthest pair across the clusters, so the final height is 10. Ask why taking the closest endpoints would give 4 instead.",
      "source": "",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "13",
      "position": 17
    },
    {
      "title": "A horizontal cut defines a partition",
      "section": "Read the dendrogram",
      "visual": "cut3",
      "body": "Cut at height 3. Trace each branch below the cut to its leaves.\nHow many groups are there? Which samples belong to each group?",
      "notes": "60–68 min. Before revealing the groups, use the tree to collect answers. The three groups are AB, C and DE. The cut is between merge heights 2 and 4.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "14",
      "position": 18
    },
    {
      "title": "A higher cut keeps more merges",
      "section": "Read the dendrogram",
      "visual": "cut5",
      "body": "Move the cut from 3 to 5. Which groups join?\nCompare the two cuts and look for the interval over which the grouping stays the same.",
      "notes": "68–75 min. At height 5, the groups are ABC and DE. Move above and below the merge at 4. Dendrogram heights describe distances under the chosen linkage. They do not measure statistical significance.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "15",
      "position": 19
    },
    {
      "title": "Read the tree by its branches",
      "section": "Read the dendrogram",
      "visual": "rotation",
      "body": "Rotate the tree around its root and compare the groups at the same cut.\nWhich features of the drawing change? Which merge heights and memberships stay the same?",
      "notes": "75–78 min. Rotate the left and right branches. Point to their changed display order and the unchanged hierarchy.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "16",
      "position": 20
    },
    {
      "title": "With two features, each sample is a point",
      "section": "Transfer to multivariate data",
      "visual": "transfer",
      "body": "Return to the nitrate–chloride plot. The first merge uses the distance between two points in this feature space.\nAdvance the analysis and compare a two-group cut with the clusters in the scatterplot.",
      "notes": "78–87 min. Use the toggle to show standardised distances. Ask how a third feature would change the distance calculation and what would remain the same in the agglomeration. A high-dimensional distance matrix still has one row and column per sample.",
      "source": "",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "17",
      "position": 21
    },
    {
      "title": "What choices shaped the clustering?",
      "section": "Before the break",
      "visual": "recap",
      "body": "Name one choice that changes the sample distances.\nName one choice that changes the merge order.\nName the choice that turns the tree into groups.",
      "notes": "87–90 min. Collect a scaling or distance example, a linkage example and a cut height. Keep the two-group HCA partition for the k-means comparison after the 15-minute break.",
      "source": "",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "18",
      "position": 22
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
