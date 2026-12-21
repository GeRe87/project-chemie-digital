export default {
  "slides": [
    {
      "title": "Hierarchical Cluster Analysis",
      "body": "Chemometrics and Statistics\n22 December 2026",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Multivariate Statistics I",
      "visual": "cover",
      "notes": "0–2 min. Recall the experimental design lecture. There we set the conditions in advance. Here the instrument gives us measurements for samples whose grouping is unknown.",
      "category": "cd:TitleSlide",
      "categoryLabel": "Title slide",
      "route": "1",
      "position": 1
    },
    {
      "title": "Nitrate first. Can you spot groups?",
      "body": "Our task is to use cluster analysis to group ten water samples by similarity.\nStart with nitrate alone. Where do you see gaps between values?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Water samples",
      "visual": "nitrate",
      "notes": "2–5 min. Show the table without site labels. Ask students to suggest three bands. These are illustrated data. Reveal the independently defined sites on the next slide.",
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
      "body": "A t-test can compare two site means. Here we have three sampling sites defined before measuring nitrate.\nA one-way ANOVA tests whether at least one of the three site means differs.",
      "source": "https://www.itl.nist.gov/div898/handbook/ppc/section2/ppc231.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Recall t-tests and ANOVA",
      "visual": "anova",
      "notes": "5–9 min. The sites are known beforehand and each row is an independent sample. Under the usual ANOVA assumptions, the large F and small p reject equal site means. Reveal the site memberships from the table row ranges.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "anova",
      "position": 3
    },
    {
      "title": "Which nitrate means differ?",
      "body": "Tukey–Kramer compares all three pairs of sites. Each simultaneous 95% interval stays clear of zero.\nAll three site means differ. Our next task is to find similar samples without supplying site labels.",
      "source": "https://itl.nist.gov/div898/handbook/prc/section4/prc471.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Recall t-tests and ANOVA",
      "visual": "tukey",
      "notes": "9–12 min. Remind students that ANOVA and Tukey test predefined groups. Inspect the zero line. Contrast testing site means with discovering groups.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "tukey",
      "position": 4
    },
    {
      "title": "The same samples now have seven measurements",
      "body": "We measured nitrate in ten water samples. One variable per sample makes this a univariate data set.\nANOVA compared the mean nitrate concentrations at three known sites. Can we group the samples without the site labels?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "From one variable to many",
      "visual": "seven-features",
      "notes": "12–16 min. Expand the table from one to seven measurements. Show that samples can agree in nitrate but differ in another variable. Explain that jointly testing predefined groups is a different question from discovering groups.",
      "steps": [
        {
          "body": "We now have seven measurements for each of the same ten samples. The data are multivariate.\nSeven separate ANOVAs would still need group labels. How can we measure similarity across all seven variables?"
        }
      ],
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
      "title": "Manhattan distance counts city blocks",
      "body": "A smaller distance means greater similarity. Imagine walking four blocks east and three north.\nEvery shortest route takes seven blocks. A step west or south adds a detour.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "takeaway": "The distance counts the blocks on a shortest route. Try the detour and count the extra steps.",
      "stepKey": "",
      "formula": "d_1(x,y)=\\sum_{i=1}^{n}|x_i-y_i|",
      "legend": "The two samples $x$ and $y$ each have $n$ measurements. Add the absolute gap on each axis. A negative step contributes its length.",
      "section": "Distances",
      "visual": "manhattan-rule",
      "notes": "16–20 min. Ask students to sketch two routes from A to B. Trace both shortest routes, then reveal the detour. The shortest length stays seven even if someone walks nine. Assume equal blocks and no blocked streets.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "manhattan",
      "position": 6
    },
    {
      "title": "Manhattan distance puts C closer to A",
      "body": "Now compare three spectrometer readings per sample. A and B differ by 4 on two channels. A and C differ by 6 on one.\nThe third signal is 4 for all three samples, so its gap is zero.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "takeaway": "A–B takes 8 steps. A–C takes 6. C is closer by 2 units.",
      "stepKey": "",
      "formula": "\\begin{aligned}d_1(A,B)&=4+4+0=8\\\\d_1(A,C)&=6+0+0=6\\end{aligned}",
      "legend": "Each addend is the absolute difference between the two sample readings at the same channel.",
      "section": "Distances",
      "visual": "manhattan",
      "notes": "20–24 min. These three signal profiles are a separate example from the water samples. Allow time to calculate both distances. Each grid step changes one signal by one unit. Ask students to trace the same two legs in the other order.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "4",
      "position": 7
    },
    {
      "title": "Euclidean distance follows the straight line",
      "body": "The two coordinate gaps form the legs of a right triangle. The straight line between the samples is the hypotenuse.\nPythagoras gives $a^2+b^2=c^2$. For more variables, add one square per gap.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "takeaway": "The two smaller squares cover the same area as the square on the diagonal.",
      "stepKey": "",
      "formula": "d_2(x,y)=\\sqrt{\\sum_{i=1}^{n}(x_i-y_i)^2}",
      "legend": "Each $x_i-y_i$ is a signed gap for one of the $n$ variables. In two dimensions the absolute gaps are $a$ and $b$, and the distance is $c$.",
      "section": "Distances",
      "visual": "euclidean-rule",
      "notes": "24–25 min. Use the same four east and three north as on the street map. The two smaller square areas add to the area of the large square. Take the positive square root to recover the length.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "euclidean",
      "position": 8
    },
    {
      "title": "Euclidean distance puts B closer to A",
      "body": "The diagonal from A to B is shorter than the two legs we walked before.\nA and C differ along only one axis. Their distance stays at 6.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "takeaway": "A–B measures 5.66 units. A–C still measures 6. B is closer by 0.34 units.",
      "stepKey": "",
      "formula": "\\begin{aligned}d_2(A,B)&=\\sqrt{4^2+4^2+0^2}\\\\&=\\sqrt{32}\\approx 5.66\\\\d_2(A,C)&=\\sqrt{6^2}=6\\end{aligned}",
      "legend": "The two nonzero gaps for A and B have equal size. The distance is the positive square root of the sum of all three squared gaps.",
      "section": "Distances",
      "visual": "euclidean",
      "notes": "25–26 min. Ask why the nearest neighbour has changed even though the samples are identical. Show that one nonzero gap gives the same distance under every Minkowski exponent.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "5",
      "position": 9
    },
    {
      "title": "Minkowski distance changes with the exponent",
      "body": "Raise each absolute gap to the power $p$, sum the results and take the $p$th root.\n$p=1$ gives Manhattan distance and $p=2$ gives Euclidean distance. Larger exponents put more weight on the largest gap.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "takeaway": "Each curve joins points one unit from the centre. All three curves meet on the axes.",
      "stepKey": "",
      "formula": "d_p(x,y)=\\left(\\sum_{i=1}^{n}|x_i-y_i|^p\\right)^{1/p}",
      "legend": "For $p\\geq 1$ this is a distance metric. Here $n$ is the number of variables, $p$ is the exponent, and $1/p$ gives the root.",
      "section": "Distances",
      "visual": "minkowski-rule",
      "notes": "26–27 min. Compare the curves on an axis, then along a diagonal. The diamond represents Manhattan, the circle Euclidean. For a finite number of variables the distance tends to the largest gap as p increases.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "minkowski",
      "position": 10
    },
    {
      "title": "When does the nearest neighbour change?",
      "body": "For A–B, two equal gaps contribute. For A–C, the only nonzero gap is 6.\nMove $p$ from 1 to 5. Where do the curves cross?",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "takeaway": "",
      "stepKey": "",
      "formula": "\\begin{aligned}d_p(A,B)&=\\sqrt[p]{2\\cdot 4^p}\\\\d_p(A,C)&=\\sqrt[p]{6^p}=6\\end{aligned}",
      "legend": "The two gaps for B are both 4. The third gap is zero in both comparisons. The graph shows the distances as functions of $p$.",
      "section": "Distances",
      "visual": "minkowski",
      "notes": "27–28 min. Start with p = 3 and return to 1 and 2. Equality occurs at p = ln(2)/ln(1.5), about 1.71. B is closer above the crossing. All three profiles stay fixed.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "6",
      "position": 11
    },
    {
      "title": "Pearson correlation compares profile shapes",
      "body": "Subtract the mean of each sample row across its channels. Pearson compares these centred profiles.\nTwo profiles can match perfectly even when one has a higher baseline.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/pear_dis.htm",
      "takeaway": "",
      "stepKey": "",
      "formula": "\\begin{aligned}d_r(x,y)&=1-r(x,y)\\\\r(x,y)&=\\frac{x_c^{\\mathsf{T}}y_c}{\\|x_c\\|_2\\,\\|y_c\\|_2}\\end{aligned}",
      "legend": "Pearson correlation is the cosine between two mean-centred profiles. For $x_c$ subtract the mean of $x$ from every channel. Do the same for $y_c$. Both profiles must vary. We use $1-r$ on a 0 to 2 scale. NIST Dataplot divides this by 2, which leaves the ranking unchanged.",
      "section": "Distances",
      "visual": "pearson-rule",
      "notes": "28–30 min. In the graphic all channels move up by the same amount. After centring the two traces coincide. Positive rescaling also leaves the shape unchanged. Correlation is undefined for a constant profile.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "pearson",
      "position": 12
    },
    {
      "title": "Which sample is closer to A?",
      "body": "Compare the two numbers within each row. Each rule has its own scale.\nManhattan favours C. The straight line favours B. Pearson favours C because A and B have opposite profile shapes.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Distances",
      "visual": "distance-comparison",
      "notes": "30–35 min. Compare rankings within rows. Ask why the signal profiles give different neighbours. Return to the water samples and identify which concentration gap dominates the Euclidean distance.",
      "steps": [
        {
          "body": "Now compare nitrate, chloride and sulfate in the water samples. All four rules put C closer to A.\nChloride differs by 24 mg/L between A and B, but only 9 mg/L between A and C. How much should that gap count?"
        }
      ],
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "distance-comparison",
      "position": 13
    },
    {
      "title": "Preprocessing starts with each measurement column",
      "body": "For each analyte, use all ten water samples to calculate one mean and one sample standard deviation.\nFollow the nitrate reading of sample A through the next steps.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
      "takeaway": "Each column describes one analyte. Pearson correlation instead centres each sample profile across its readings.",
      "stepKey": "raw",
      "formula": "x_{A,1}=4\\ \\mathrm{mg/L}",
      "legend": "The input has ten rows and three columns. $n=10$ and $s_j$ uses $n-1=9$ degrees of freedom. A, B and C are the three samples displayed.",
      "section": "Distances",
      "visual": "preprocessing",
      "notes": "35–46 min. Compare A–B with A–C under four ways of treating each column. Let students calculate the nitrate z-score for A and predict which distances will change. End by switching to B–C and B–D to see a change in rank. All preprocessing uses the ten water samples.",
      "steps": [
        {
          "title": "Centring moves the origin of each column",
          "body": "Subtract each column mean from all ten readings in that column. Its new mean is zero, and its spread stays the same.\nAll pairwise gaps stay the same. The shape of a sample profile can still change.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "Pearson changes because we subtract a different mean for each analyte. The other three distances stay the same.",
          "stepKey": "centred",
          "formula": "\\begin{aligned}x'_{ij}&=x_{ij}-\\bar x_j\\\\x'_{A,1}&=4-14.8=-10.8\\end{aligned}",
          "legend": "Column centring across samples differs from the row centring inside Pearson correlation. A common shift of both samples cancels in each coordinate difference."
        },
        {
          "title": "Scaling changes how much each variable counts",
          "body": "Start again with the raw values. Divide each reading by its column’s standard deviation. Each column now has unit standard deviation.\nA gap of one means one standard deviation for that analyte.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "The chloride gap between A and B is 24 mg/L. Dividing by 19.64 mg/L gives a gap of about 1.22 standard deviations.",
          "stepKey": "scaled",
          "formula": "\\begin{aligned}x'_{ij}&=\\frac{x_{ij}}{s_j}\\\\x'_{A,1}&=\\frac{4}{8.23}\\approx 0.486\\end{aligned}",
          "legend": "Here scaling means division by the sample standard deviation without subtracting the mean. This requires nonzero spread in each column. Calculations use unrounded values."
        },
        {
          "title": "Autoscaling combines both operations",
          "body": "Subtract the column mean, then divide by the column standard deviation. Each column now has mean zero and standard deviation one.\nA negative z-score means the reading is below the average.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "The Euclidean gaps match those after scaling alone. Pearson can change again because centring changes the profiles.",
          "stepKey": "auto",
          "formula": "\\begin{aligned}z_{ij}&=\\frac{x_{ij}-\\bar x_j}{s_j}\\\\z_{A,1}&=\\frac{4-14.8}{8.23}\\approx-1.312\\end{aligned}",
          "legend": "Autoscaling here means a z-score for each variable across the ten samples. A z-score of 1 places a reading one standard deviation above its column mean. Calculations use unrounded values."
        },
        {
          "title": "Can preprocessing change the nearest neighbour?",
          "body": "Keep nitrate, chloride and sulfate. Now take B as the reference and compare C with D using Euclidean distance.\nChloride has the largest spread. Scaling reduces the weight of the large chloride gap between B and C.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "D is closer in mg/L. C is closer after scaling. Subtracting the column means alone leaves the ranking unchanged.",
          "stepKey": "rank",
          "formula": "\\begin{aligned}|B-C|&=(1,15,1)\\\\|B-D|&=(7,2,8)\\end{aligned}",
          "legend": "Absolute gaps are listed in nitrate, chloride, sulfate order. For this Euclidean comparison, division by the three standard deviations changes the ranking."
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "preprocessing",
      "position": 14
    },
    {
      "title": "Scaling can change the order of distances",
      "body": "Return to nitrate and chloride only. Which pair is closer, A–C or B–D? Change the chloride unit from mg/L to µg/L and compare the bars.\nNow autoscale both variables. Which pair is closer now?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Distances",
      "visual": "scaling",
      "notes": "46–48 min. B–D is closer than A–C with the raw values. Standardising both variables reverses that order. H–I remains the closest pair overall. Each axis fits the display independently, so read distances from the bars. Discuss when a feature deserves more weight.",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "8",
      "position": 15
    },
    {
      "title": "One distance for every pair of samples",
      "body": "Place the same samples along the rows and columns. A cell gives the distance between its row sample and its column sample.\nRead B–D and D–B. They agree because distance is symmetric. Each sample has zero distance to itself.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Distances",
      "visual": "distance-matrix",
      "notes": "48–50 min. Use four of the ten water samples to show the distance matrix. Select a pair and connect its two mirrored positions. Then distinguish this pair-by-pair table from the original measurements.",
      "illustration": {
        "file": "sample-distance.svg",
        "alt": "A double-headed arrow connects two bottles. Either order describes the same sample pair."
      },
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "distance-matrix",
      "position": 16
    },
    {
      "title": "Data matrix. Samples by variables",
      "body": "Put the original measurements in a data matrix. Each row describes one sample. Each column holds one measured variable.\nRead across a row to get its feature vector. In a distance matrix, both axes list samples instead.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Organising data",
      "visual": "sample-table",
      "notes": "50–52 min. Locate sample B in the original matrix and contrast that row with B in the distance matrix.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "sample-table",
      "position": 17
    },
    {
      "title": "Data cube. Add a measurement round",
      "body": "Repeat the same panel on the same samples. Each round gives a new sample-by-variable matrix.\nKeep the matrices as layers. Each value is indexed by sample, variable and round.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Organising data",
      "visual": "data-cube",
      "notes": "52–53 min. Find the first nitrate reading for B in the second row of the first layer. Point to the three labelled layers and count 10 × 7 × 3. Only the first layer represents the measurements seen so far.",
      "illustration": {
        "file": "measurement-cube.svg",
        "alt": "Three sample-by-variable matrices stack into a data cube with 10 samples, 7 variables and 3 measurement rounds."
      },
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "data-cube",
      "position": 18
    },
    {
      "title": "Data tensor. Keep the axes that describe the object",
      "body": "One RGB image is also a data cube. Three axes locate a value: row, column and colour channel.\nStack images of the same size and add an image axis. Now there are four axes. Tensor is the general term for arrays like these.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Organising data",
      "visual": "image-tensor",
      "notes": "53–54 min. Connect the image cube to the measurement cube. Select a pixel and follow it across channels. Explain that cube describes the three axes even when their lengths differ. Then return to data with one row per sample for the first clustering example.",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "image-tensor",
      "position": 19
    },
    {
      "title": "Start HCA with five samples",
      "body": "HCA starts from pairwise distances. Here we use five numbers from a separate example so we can check each step by hand. Each sample starts in its own cluster.\nFind the smallest off-diagonal distance. Which pair should we merge first?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Agglomerative HCA",
      "visual": "start",
      "notes": "54–57 min. Use the number line to check distances before picking the first pair. The HCA display omits self-distances from the merge search.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "9",
      "position": 20
    },
    {
      "title": "The first merge introduces a new question",
      "body": "A and B merge at distance 1.\nNow AB has two members. How far is the new cluster AB from C?",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Agglomerative HCA",
      "visual": "first",
      "notes": "57–59 min. Point to the joined labels, the highlighted candidate distances and the branch at height 1. Let pairs of students propose a rule before introducing the names.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "10",
      "position": 21
    },
    {
      "title": "Linkage defines the distance between two clusters",
      "body": "From AB to C, the sample distances are 4 and 3.\nSingle linkage uses the nearest pair and gives 3. Complete linkage uses the farthest pair and gives 4.\nApply the chosen rule to every pair of active clusters.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Agglomerative HCA",
      "visual": "linkage",
      "notes": "59–62 min. Ask how the rule generalises when both clusters contain multiple samples. Use the selected row to compare both linkage distances.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "11",
      "position": 22
    },
    {
      "title": "Build the dendrogram one merge at a time",
      "body": "Predict the next merge from the highlighted minimum. Then advance one step.\nWatch the new row and column in the matrix and the branch at the same distance in the tree.",
      "source": "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Agglomerative HCA",
      "visual": "build",
      "notes": "62–69 min. Let the class call the next pair and its height for each step. Finish complete linkage, then reset and replay single linkage to compare the heights. Discuss why the vertical coordinate carries the merge information.",
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "12",
      "position": 23
    },
    {
      "title": "Predict the last complete-linkage height",
      "body": "The two clusters are ABC and DE.\nWhich pair of samples determines their complete-linkage distance? Commit to a height before revealing the merge.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Agglomerative HCA",
      "visual": "last",
      "notes": "69–72 min. Give two minutes for a prediction. A and E are the farthest pair across the clusters, so the final height is 10. Ask why taking the closest endpoints would give 4 instead.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "13",
      "position": 24
    },
    {
      "title": "A horizontal cut defines a partition",
      "body": "Cut at height 3. Trace each branch below the cut to its leaves.\nHow many groups are there? Which samples belong to each group?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "cut3",
      "notes": "72–76 min. Before revealing the groups, use the tree to collect answers. The three groups are AB, C and DE. The cut is between merge heights 2 and 4.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "14",
      "position": 25
    },
    {
      "title": "A higher cut keeps more merges",
      "body": "Move the cut from 3 to 5. Which groups join?\nCompare the two cuts and look for the interval over which the grouping stays the same.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "cut5",
      "notes": "76–80 min. At height 5, the groups are ABC and DE. Move above and below the merge at 4. Dendrogram heights describe distances under the chosen linkage. They do not measure statistical significance.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "15",
      "position": 26
    },
    {
      "title": "Read the tree by its branches",
      "body": "Rotate the tree around its root and compare the groups at the same cut.\nWhich features of the drawing change? Which merge heights and memberships stay the same?",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "rotation",
      "notes": "80–82 min. Rotate the left and right branches. Point to their changed display order and the unchanged hierarchy.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "16",
      "position": 27
    },
    {
      "title": "With two features, each sample is a point",
      "body": "Return to the nitrate–chloride plot. The first merge uses the distance between two points in this feature space.\nAdvance the analysis and compare a two-group cut with the clusters in the scatterplot.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Transfer to multivariate data",
      "visual": "transfer",
      "notes": "82–87 min. Use the toggle to show standardised distances. Ask how a third feature would change the distance calculation and what would remain the same in the agglomeration. A high-dimensional distance matrix still has one row and column per sample.",
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "17",
      "position": 28
    },
    {
      "title": "What choices shaped the clustering?",
      "body": "Name one choice that changes the sample distances.\nName one choice that changes the merge order.\nName the choice that turns the tree into groups.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Before the break",
      "visual": "recap",
      "notes": "87–90 min. Collect a scaling or distance example, a linkage example and a cut height. Keep the two-group HCA partition for the k-means comparison after the 15-minute break.",
      "illustration": {
        "file": "clustering-recap.svg",
        "alt": "A measurement table leads to a symmetric pairwise distance matrix, then to a dendrogram with a horizontal cut."
      },
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "18",
      "position": 29
    }
  ],
  "signals": [
    {
      "label": "A",
      "values": [
        1.0,
        1.0,
        4.0
      ]
    },
    {
      "label": "B",
      "values": [
        5.0,
        5.0,
        4.0
      ]
    },
    {
      "label": "C",
      "values": [
        7.0,
        1.0,
        4.0
      ]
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
