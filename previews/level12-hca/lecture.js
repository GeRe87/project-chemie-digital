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
      "source": "https://www.itl.nist.gov/div898/handbook/prc/section4/prc433.htm",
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
      "formula": "d_1(x,y)=\\sum_{j=1}^{m}|x_j-y_j|",
      "legend": "The two samples $x$ and $y$ each have $m$ measurements. Add the absolute gap on each axis. A negative step contributes its length.",
      "section": "Distances",
      "visual": "manhattan-rule",
      "notes": "16–20 min. Ask students to sketch two routes from A to B. Trace both shortest routes, then reveal the detour. The shortest length stays seven even if someone walks nine. Assume equal blocks and no blocked streets.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "manhattan",
      "position": 6
    },
    {
      "title": "Manhattan distance puts R closer to P",
      "body": "Consider three example spectra P, Q and R. Each column gives the signal at one wavelength in arbitrary units (a.u.).\nChannel 3 reads 4 in every spectrum, so its gap is zero.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/mandis.htm",
      "takeaway": "P–Q takes 8 steps. P–R takes 6. R is closer by 2 units.",
      "stepKey": "",
      "formula": "\\begin{aligned}d_1(P,Q)&=4+4+0=8\\\\d_1(P,R)&=6+0+0=6\\end{aligned}",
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
      "formula": "d_2(x,y)=\\sqrt{\\sum_{j=1}^{m}(x_j-y_j)^2}",
      "legend": "Each $x_j-y_j$ is a signed gap for one of the $m$ variables. In two dimensions the absolute gaps are $a$ and $b$, and the distance is $c$.",
      "section": "Distances",
      "visual": "euclidean-rule",
      "notes": "24–25 min. Use the same four east and three north as on the street map. The two smaller square areas add to the area of the large square. Take the positive square root to recover the length.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "euclidean",
      "position": 8
    },
    {
      "title": "Euclidean distance puts Q closer to P",
      "body": "The diagonal from P to Q is shorter than the two legs we walked before.\nP and R differ along only one axis. Their distance stays at 6.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/eucldist.htm",
      "takeaway": "P–Q measures 5.66 units. P–R still measures 6. Q is closer by 0.34 units.",
      "stepKey": "",
      "formula": "\\begin{aligned}d_2(P,Q)&=\\sqrt{4^2+4^2+0^2}\\\\&=\\sqrt{32}\\approx 5.66\\\\d_2(P,R)&=\\sqrt{6^2}=6\\end{aligned}",
      "legend": "The two nonzero gaps for P and Q have equal size. The distance is the positive square root of the sum of all three squared gaps.",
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
      "formula": "d_p(x,y)=\\left(\\sum_{j=1}^{m}|x_j-y_j|^p\\right)^{1/p}",
      "legend": "For $p\\geq 1$ this is a distance metric. Here $m$ is the number of variables, $p$ is the exponent, and $1/p$ gives the root.",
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
      "body": "For P–Q, two equal gaps contribute. For P–R, the only nonzero gap is 6.\nMove $p$ from 1 to 5. Where do the curves cross?",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/minkdist.htm",
      "takeaway": "",
      "stepKey": "",
      "formula": "\\begin{aligned}d_p(P,Q)&=\\sqrt[p]{2\\cdot 4^p}\\\\d_p(P,R)&=\\sqrt[p]{6^p}=6\\end{aligned}",
      "legend": "The two gaps for Q are both 4. The third gap is zero in both comparisons. The graph shows the distances as functions of $p$.",
      "section": "Distances",
      "visual": "minkowski",
      "notes": "27–28 min. Start with p = 3 and return to 1 and 2. Equality occurs at p = ln(2)/ln(1.5), about 1.71. Q is closer above the crossing. All three profiles stay fixed.",
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "6",
      "position": 11
    },
    {
      "title": "Pearson correlation compares profile shapes",
      "body": "Subtract each profile’s mean. Here the two curves then coincide, so $r=1$.\nWe use $1-r$, twice the NIST Dataplot dissimilarity. Both scales give the same ranking.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/pear_dis.htm",
      "takeaway": "",
      "stepKey": "",
      "formula": "\\begin{aligned}d_r(x,y)&=1-r(x,y)\\\\r(x,y)&=\\frac{x_c^{\\mathsf{T}}y_c}{\\|x_c\\|_2\\,\\|y_c\\|_2}\\end{aligned}",
      "legend": "Pearson correlation is the cosine between two mean-centred profiles. For $x_c$ subtract the mean of $x$ from every channel. Do the same for $y_c$. Both profiles must vary. We use $1-r$ on a 0 to 2 scale. NIST Dataplot uses $(1-r)/2$ on a 0 to 1 scale. Both rank the pairs in the same order.",
      "section": "Distances",
      "visual": "pearson-rule",
      "notes": "28–30 min. In the graphic all channels move up by the same amount. After centring the two traces coincide. Positive rescaling also leaves the shape unchanged. Correlation is undefined for a constant profile.",
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "pearson",
      "position": 12
    },
    {
      "title": "Which spectrum is closer to P?",
      "body": "For the same spectra, Manhattan favours R and Euclidean distance favours Q.\nP and Q vary in opposite directions ($r=-1$). P and R have zero correlation ($r=0$).",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "takeaway": "",
      "stepKey": "spectra",
      "section": "Distances",
      "visual": "distance-comparison",
      "notes": "30–33 min. First change only the distance rule for P, Q and R. Then switch to a different data set, water samples A, B and C. Finally keep the water data fixed and vary only the units. Mixed-unit raw distances show how the numerical scale weights each variable. Compare within each row.",
      "steps": [
        {
          "title": "Back to the water samples. Is B or C closer to A?",
          "body": "Return to water samples A, B and C. Use just three of the seven measurements. The third is now sulfate (16, 18 and 17 mg/L).\nChloride differs by 24 mg/L for A–B and 9 mg/L for A–C. All four rules put C closer to A.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
          "takeaway": "",
          "stepKey": "water"
        },
        {
          "title": "Can a change of units switch the nearest neighbour?",
          "body": "Keep the same water samples. Converting all three columns to µg/L multiplies every Euclidean distance by 1,000.\nConvert only nitrate. Its gaps grow from 1 and 2 to 1,000 and 2,000. Squaring gives $1000^2$ times the weight.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
          "takeaway": "Nitrate now dominates the sum of squares. B appears closer because its nitrate level is closer to A’s. The samples themselves have stayed the same.",
          "stepKey": "units"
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
      "legend": "The input has ten rows and three columns. $n=10$ and $s_j$ uses $n-1=9$ degrees of freedom. The distance tables compare samples A, B and C.",
      "section": "Distances",
      "visual": "preprocessing",
      "notes": "33–39 min. Compare A–B with A–C under four ways of treating each column. Let students calculate the nitrate z-score for A and predict which distances will change. End by switching to B–C and B–D to see a change in rank. All preprocessing uses the ten water samples.",
      "steps": [
        {
          "title": "Centring moves the origin of each column",
          "body": "Subtract the column mean from each reading. The spread stays the same.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "Pearson changes because we subtract a different mean for each analyte. The other three distances stay the same.",
          "stepKey": "centred",
          "formula": "\\begin{aligned}x'_{ij}&=x_{ij}-\\bar x_j\\\\x'_{A,1}&=4-14.8=-10.8\\end{aligned}",
          "legend": "Column centring across samples differs from the row centring inside Pearson correlation. A common shift of both samples cancels in each coordinate difference."
        },
        {
          "title": "Scaling changes how much each variable counts",
          "body": "Divide each raw reading by its column’s standard deviation.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "The chloride gap between A and B is 24 mg/L. Dividing by 19.64 mg/L gives a gap of about 1.22 standard deviations.",
          "stepKey": "scaled",
          "formula": "\\begin{aligned}x'_{ij}&=\\frac{x_{ij}}{s_j}\\\\x'_{A,1}&=\\frac{4}{8.23}\\approx 0.486\\end{aligned}",
          "legend": "Here scaling means division by the sample standard deviation without subtracting the mean. This requires nonzero spread in each column. Calculations use unrounded values."
        },
        {
          "title": "Autoscaling combines both operations",
          "body": "Centre each column, then divide by its standard deviation.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
          "takeaway": "A, B and C fall below all three means. For sulfate, F is exactly at the mean (0) and J is 1.285 standard deviations above it.\nThe Euclidean distances match those after scaling alone.",
          "stepKey": "auto",
          "formula": "\\begin{aligned}z_{ij}&=\\frac{x_{ij}-\\bar x_j}{s_j}\\\\z_{A,1}&=\\frac{4-14.8}{8.23}\\approx-1.312\\end{aligned}",
          "legend": "Autoscaling here means a z-score for each variable across the ten samples. Negative values lie below the mean and positive values lie above it. Pearson can change again because centring changes the profiles. Calculations use unrounded values."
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
      "title": "One distance for every pair of samples",
      "body": "For a hand calculation, use just nitrate and chloride in mg/L for A to D, without scaling. Each cell gives a Euclidean distance.\nRead B–D and D–B. They agree because distance is symmetric. Each sample has zero distance to itself.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Distances",
      "visual": "distance-matrix",
      "notes": "39–41 min. Use four of the ten water samples to show the distance matrix. Select a pair and connect its two mirrored positions. Then distinguish this pair-by-pair table from the original measurements.",
      "illustration": {
        "file": "sample-distance.svg",
        "alt": "A double-headed arrow connects two bottles. Either order describes the same sample pair."
      },
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "distance-matrix",
      "position": 15
    },
    {
      "title": "HCA starts with the distance matrix",
      "body": "Hierarchical cluster analysis (HCA) starts here with one cluster per sample. Rebuild the matrix first. Each sample is zero distance from itself.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "diagonal",
      "section": "Agglomerative HCA",
      "visual": "walkthrough",
      "notes": "41–60 min. Rebuild the same matrix from water samples A to D. Ask students to predict each result before advancing. After the first bridge calculate the two new distances together. Average linkage gives equal weight to each original cross-pair. Keep full precision until display. Trace the second bridge and the last average, then ask why the algorithm stops at a single zero.",
      "notation": "A–D identify individual samples. Joined letters such as BD denote one cluster. $d(i,j)$ is the Euclidean distance between samples or the average of all cross-distances between clusters, in mg/L. Square the nitrate and chloride gaps, add them and take the square root. $i<j$ counts each pair once, excluding the diagonal. The minimum gives the next bridge height $h$. Each merge replaces two groups by one. $D=[0]$ is the last self-distance. $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "Calculate the distance between A and B",
          "body": "Subtract the readings column by column. Square both gaps, add them and take the square root. Enter the result in both mirrored cells.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-AB"
        },
        {
          "title": "Calculate the distance between A and C",
          "body": "A and C differ by 2 mg/L in nitrate and 9 mg/L in chloride. Reversing the order gives the same distance.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-AC"
        },
        {
          "title": "Calculate the distance between A and D",
          "body": "Row A is now complete. We also know every value in column A because the matrix is symmetric.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-AD"
        },
        {
          "title": "Calculate the distance between B and C",
          "body": "Compare B and C. Their nitrate levels are close, but their chloride concentrations differ by 15 mg/L.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-BC"
        },
        {
          "title": "Calculate the distance between B and D",
          "body": "Compare B and D. The nitrate gap is 7 mg/L and the chloride gap is just 2 mg/L. Fill both cells.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-BD"
        },
        {
          "title": "Calculate the distance between C and D",
          "body": "One last pair completes the matrix. Six calculations fill twelve cells. The four zeros lie on the diagonal.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pair-CD"
        },
        {
          "title": "Which two samples should we merge first?",
          "body": "Start with four separate clusters. Search above the diagonal for the smallest distance. Ignore the diagonal because a sample cannot merge with itself.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "move"
        },
        {
          "title": "The smallest distance joins B and D",
          "body": "The two highlighted entries describe the same pair. Read the value once. It sets the height of the first bridge.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "find-1"
        },
        {
          "title": "Draw the first bridge at the merge distance",
          "body": "Place B and D side by side. Draw both stems up to the distance on the vertical axis and connect them. The horizontal spacing carries no distance information.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "bridge-1"
        },
        {
          "title": "How far is A from the new cluster BD?",
          "body": "Average linkage uses every pair across the two groups. For A and BD, average the distances from A to B and from A to D.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "mean-1-A"
        },
        {
          "title": "How far is C from BD?",
          "body": "Repeat the calculation for C. We now have both distances for the new row and column. The distance between A and C stays the same.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "mean-1-C"
        },
        {
          "title": "Replace B and D with one cluster",
          "body": "Remove rows and columns B and D. Insert one row and one column for BD using the two averages. Three clusters remain.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "reduce-1"
        },
        {
          "title": "Find the minimum in the smaller matrix",
          "body": "Check only the three distances above the diagonal. A and C are closer to each other than either is to BD.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "find-2"
        },
        {
          "title": "Draw the second bridge",
          "body": "Move C next to A. The existing BD branch moves as a unit and keeps its height. Join A and C at their own distance.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "bridge-2"
        },
        {
          "title": "How far apart are AC and BD?",
          "body": "There are four cross-pairs. Average A–B, A–D, C–B and C–D. Each highlighted value already averages two pairs, so both count equally here.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "mean-2-BD"
        },
        {
          "title": "Replace A and C with AC",
          "body": "The two remaining clusters are AC and BD. Their average distance appears twice in the matrix, once in each direction.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "reduce-2"
        },
        {
          "title": "Which height will join the last two clusters?",
          "body": "Only one distinct pair remains. Its distance sets the final height. Read it on the same vertical scale as before.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "find-3"
        },
        {
          "title": "Connect the two existing branches",
          "body": "Start at the top of each earlier bridge. Extend both stems to the final height and join them. All four samples now share one branch.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "bridge-3"
        },
        {
          "title": "One cluster remains",
          "body": "Replace AC and BD with ABCD. Only the distance from the cluster to itself remains. With no other cluster to compare, the algorithm stops.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "reduce-3"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "hca",
      "position": 16
    },
    {
      "title": "A horizontal cut defines a partition",
      "body": "Cut the same tree at height 8. Trace each branch below the cut to its leaves.\nHow many groups are there? Which samples belong to each group?",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "cut8",
      "notes": "60–62 min. At 8, the groups are A, C and BD. The cut is between 7.28 and 9.22.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "14",
      "position": 17
    },
    {
      "title": "A higher cut keeps more merges",
      "body": "Move the cut from 8 to 12. Which groups join?\nCompare the two cuts and look for the interval over which the grouping stays the same.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "cut12",
      "notes": "62–64 min. At 12, the groups are AC and BD. Vary the cut around 9.22 and 21.07. Merge heights describe distances under the chosen linkage.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "15",
      "position": 18
    },
    {
      "title": "Read the tree by its branches",
      "body": "Rotate the tree around its root and compare the groups at the same cut.\nWhich features of the drawing change? Which merge heights and memberships stay the same?",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
      "takeaway": "",
      "stepKey": "",
      "section": "Read the dendrogram",
      "visual": "rotation",
      "notes": "64–65 min. Rotate the left and right branches. Point to their changed display order and the unchanged hierarchy.",
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "16",
      "position": 19
    },
    {
      "title": "What can we see in 100 raw water samples?",
      "body": "Conductivity and iron account for 98% of the raw squared variation in these units. The tree mixes samples from all five simulated groups, even though each group has similar scatter.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "raw",
      "section": "100 simulated water samples",
      "visual": "walkthrough",
      "notes": "65–68 min. The same 100 simulated profiles have ten variables each. Each colour marks one of the five known source groups, never an input to clustering. Conductivity and iron together account for 98.2% of the total raw sum of squared deviations in the units shown. At k = 5 every raw cluster contains samples from all five sources. Discuss how the choice of units changes Euclidean distances. Autoscaling gives every column unit sample variance. It can amplify noise in other datasets.",
      "notation": "EC denotes electrical conductivity in microsiemens per centimetre. Fe is iron concentration in micrograms per litre. $x_{ij}$ is the raw measurement for sample $i$ and column $j$. Subtract that column’s mean $\\bar x_j$ and divide by its sample standard deviation $s_j$ across all 100 rows. The resulting $z_{ij}$ is unitless. RMS denotes the square root of the mean squared distance to a group centre.",
      "steps": [
        {
          "title": "Autoscaling reveals the five groups",
          "body": "Centre each column and divide by its standard deviation. In the new tree each colour has its own branch. The root mean square (RMS) distance to each group centre shows similar scatter.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "scaled"
        }
      ],
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "water-100",
      "position": 20
    },
    {
      "title": "How many clusters do we need?",
      "body": "A high cut crosses two branches. These two meta-clusters contain 40 and 60 water samples. Is that enough detail for our question?",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
      "takeaway": "",
      "stepKey": "families",
      "section": "How many clusters?",
      "visual": "walkthrough",
      "notes": "68–70 min. Let students propose a cut. Both levels are meaningful in this simulation. The broad split identifies two chemical families. The lower cut separates five profiles. Group size is unrelated to vertical height. The spread shown is the root mean squared distance to each group centroid in z units.",
      "notation": "$k$ counts the branches crossing a horizontal cut. There are 100 samples. At the high cut the two groups contain 40 and 60 samples. At the lower cut these split into two and three branches of 20 samples each.",
      "steps": [
        {
          "title": "A lower cut separates five water profiles",
          "body": "Follow the same two branches down. The first splits into two groups and the second into three. Each group contains 20 samples. Which cuts give us useful information?",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
          "takeaway": "",
          "stepKey": "profiles"
        }
      ],
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "cluster-count",
      "position": 21
    },
    {
      "title": "What does z mean for one water sample?",
      "body": "Each z-score tells us how many standard deviations a reading lies above or below its column mean. The ten scores in one row form the sample profile zᵢ.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrscal.htm",
      "takeaway": "",
      "stepKey": "profile",
      "section": "Choosing a cut",
      "visual": "walkthrough",
      "notes": "70–74 min. Start with sample 001. Each column has its own mean and sample standard deviation. At k = 1 the centre is the zero vector because the columns are centred. At higher k, take column means within each group. WSS sums the squared distances across all 100 samples. These are cuts of the same average-linkage tree. A bend is a visual heuristic.",
      "notation": "$x_{ij}$ is the reading of sample $i$ on variable $j$. Subtract its column mean $\\bar x_j$ and divide by the sample standard deviation $s_j$ to obtain $z_{ij}$. Column 1 is nitrate in mg/L. $\\mathbf z_i$ holds all ten unitless scores for sample $i$. Group $G_g$ contains $n_g$ samples and has mean profile $\\bar{\\mathbf z}_g$. $\\|\\cdot\\|^2$ sums squared coordinate differences. WSS sums these squared distances to each group’s own centre over all $k$ groups. An arrow marks a change of $k$, and $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "How much variation remains within each cluster?",
          "body": "Each group has a mean profile z̄g. The within-cluster sum of squares (WSS) adds the squared distances from every sample profile zᵢ to its own group centre.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
          "takeaway": "",
          "stepKey": "one"
        },
        {
          "title": "The first split nearly halves the variation",
          "body": "Keep every sample’s z-scores fixed. For each of the two groups, average the ten columns separately. Measure each sample’s squared distance to its own new mean profile.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
          "takeaway": "",
          "stepKey": "two"
        },
        {
          "title": "Three groups need three mean profiles",
          "body": "For each variable, average the z-scores of the n_g samples in group g. Only the two new groups need new centres. The other group keeps its centre.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
          "takeaway": "",
          "stepKey": "three"
        },
        {
          "title": "What do we gain by splitting the families?",
          "body": "Lower the cut to four and then five groups. We now have five mean profiles, each with ten coordinates. Sum the squared distances to the corresponding centres again.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
          "takeaway": "",
          "stepKey": "five"
        },
        {
          "title": "The elbow marks diminishing returns",
          "body": "Compare the drop from four to five groups with the drop from five to six. The curve flattens near five. Two gives a broad description, while five retains the finer profiles.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
          "takeaway": "",
          "stepKey": "tail"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "elbow",
      "position": 22
    },
    {
      "title": "How far can we move a cut without changing k?",
      "body": "Read down from the final merge h₁ to the next merge h₂. A cut between them gives two groups. Our rule ranks all such gaps by their absolute width.",
      "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
      "takeaway": "",
      "stepKey": "start",
      "section": "Choosing a cut",
      "visual": "walkthrough",
      "notes": "74–77 min. Our heuristic compares absolute gaps between consecutive merge heights for every k from 2 to 99. The widest is the first candidate. The runner-up gives a finer alternative here. The workshop reference discusses a related relative-gap criterion. No universal significance threshold is implied. A midpoint is a convenient choice within a gap, not its width.",
      "notation": "Count heights from the top. $h_1$ is the final merge height and $h_k$ is the height of the merge that leaves $k$ groups. $\\Delta_k$ is the absolute gap between the two neighbouring heights. The midpoint $h_{\\mathrm{cut}}$ is their sum divided by two. All heights use average linkage on unitless, autoscaled data. $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "The widest gap gives two clusters",
          "body": "The largest gap is 1.676. It spans heights 3.796 to 5.472. A cut anywhere inside this band crosses the same two branches.",
          "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
          "takeaway": "",
          "stepKey": "two"
        },
        {
          "title": "Three and four clusters need precise cuts",
          "body": "For three groups, the interval is only 0.120 wide. For four it shrinks to 0.012. A small change in cut height can change the number of groups.",
          "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
          "takeaway": "",
          "stepKey": "middle"
        },
        {
          "title": "The second widest gap gives five clusters",
          "body": "The gap from 2.491 to 3.664 is the second largest. It gives five groups. The third widest gap is only 0.185.",
          "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
          "takeaway": "",
          "stepKey": "five"
        },
        {
          "title": "Which heights should we use for the cuts?",
          "body": "The widest gap favours two families. The next widest gives five profiles. Cut halfway inside either interval to leave equal room above and below. The question determines which level to report.",
          "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
          "takeaway": "",
          "stepKey": "cuts"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "height-gaps",
      "position": 23
    },
    {
      "title": "Average linkage uses every cross-pair",
      "body": "Start with the familiar rule. Seven points form three groups. The six distances between ABC and DE have the lowest mean, so these two groups merge next.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
      "takeaway": "",
      "stepKey": "average",
      "section": "Linkage rules",
      "visual": "walkthrough",
      "notes": "77–82 min. All four trees use the same seven points. Compare the next merge after ABC, DE and FG have formed. Begin with average linkage. Minimum and single mean the same thing, as do maximum and complete. In the Ward tree, height is the increase in WSS.",
      "notation": "$X,Y$ are groups of sizes $n_X,n_Y$. Lowercase $x,y$ denote members and bars denote the group centres. $d(x,y)$ is Euclidean distance. For group distance $d(X,Y)$ take the mean, minimum or maximum across all cross-pairs as specified. Ward’s $\\Delta\\mathrm{WSS}$ multiplies the squared Euclidean distance $\\|\\bar x-\\bar y\\|^2$ by $n_X n_Y/(n_X+n_Y)$. Its unit is squared coordinate units.",
      "steps": [
        {
          "title": "Single linkage uses the minimum distance",
          "body": "Keep the same points and groups. C and F are the closest neighbours across groups, so one short link now joins ABC to FG.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
          "takeaway": "",
          "stepKey": "single"
        },
        {
          "title": "Complete linkage uses the maximum distance",
          "body": "For each candidate merge, find the largest distance across the two groups. Choose the smallest of these maxima. DE now joins FG.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=39",
          "takeaway": "",
          "stepKey": "complete"
        },
        {
          "title": "Ward’s method minimises the increase in WSS",
          "body": "Try each merge and measure how much it increases the sum of squared distances to the group centres. Ward accounts for both group sizes. The axis now shows the increase in WSS.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "ward"
        }
      ],
      "category": "cd:DerivationSlide",
      "categoryLabel": "Derivation",
      "route": "linkage",
      "position": 24
    },
    {
      "title": "Two-way HCA starts with a heatmap",
      "body": "Each row is one water sample. Each column is a measurement. Teal means below that variable’s mean and red means above it. Read one row across to see its chemical profile.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=936389#page=5",
      "takeaway": "",
      "stepKey": "matrix",
      "section": "Two-way hierarchical clustering",
      "visual": "walkthrough",
      "notes": "82–86 min. Use the same 100 by 10 autoscaled matrix. Cluster row profiles and then the ten variable vectors, both with Euclidean distance and average linkage. Reordering preserves every observation. The trees have different distance scales. Hover or tap a cell to inspect a value. The column tree places similar profiles together. It does not rank variables by importance or identify causes.",
      "notation": "$Z$ is a real matrix of 100 samples by 10 variables. $z_{iv}$ is the standardised score of sample $i$ on variable $v$. $d(i,j)$ compares rows across all ten variables. $d(u,v)$ compares columns across all 100 rows. In each case sum the squared differences over the indicated index and take the square root for a unitless Euclidean distance.",
      "steps": [
        {
          "title": "First, bring similar samples together",
          "body": "Use all ten measurements to compare samples. Move each row to its position in the sample tree on the left. The five groups now form horizontal bands.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=936389#page=5",
          "takeaway": "",
          "stepKey": "rows"
        },
        {
          "title": "Then bring similar measurements together",
          "body": "The second tree groups columns with similar profiles across all 100 samples. Each cell keeps its value. This tree cannot rank measurements by importance.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=936389#page=5",
          "takeaway": "",
          "stepKey": "columns"
        }
      ],
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "two-way",
      "position": 25
    },
    {
      "title": "Ten informative measurements separate the groups",
      "body": "For this simulation, replace conductivity and iron with sodium and calcium. Now all ten variables carry a group signal. The two distance ranges are separate.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "signal",
      "section": "Noise and similarity",
      "visual": "walkthrough",
      "notes": "86–89 min. Use the same sample identities and simulated group labels. For this controlled variant replace conductivity and iron with simulated sodium and calcium. Keep all ten informative readings fixed and add 90 independent noise channels. Scale each column to unit variance. The known groups are used only to check the results. The nearest-neighbour count describes this simulation, not an accuracy estimate for future samples. Feature selection requires separate evidence.",
      "notation": "$i,j$ are sample IDs. The superscript $m$ in $d^{(m)}$ counts the autoscaled variables used to compute a unitless Euclidean distance. The nearest neighbour is the other sample with the smallest distance. The count measures how often it has the same simulated group label. $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "What happens when we add 90 noise variables?",
          "body": "Keep the ten signals and add 90 random measurements. Autoscaling gives every column equal variance. Noise now contributes to every distance, and the two ranges overlap.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "mixed"
        },
        {
          "title": "Who is closest to sample 001?",
          "body": "With 10 variables, sample 041 in group 1 is closest to 001. With 100, sample 090 in group 5 is closest. The heatmap alone cannot reliably identify the ten signals.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "neighbour"
        }
      ],
      "category": "cd:UseCaseSlide",
      "categoryLabel": "Use-case introduction",
      "route": "noise",
      "position": 26
    },
    {
      "title": "HCA can reveal structure at several scales",
      "body": "Can we let individual samples change groups after the first assignment?",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "",
      "section": "Reading a hierarchy of water samples",
      "visual": "hca-summary",
      "notes": "89–90 min. Return to the five water profiles and discuss preprocessing and linkage. Pause for 15 minutes. After the break, ask what would happen if a sample could move to a better group.",
      "comparison": [
        [
          "Tree and cut",
          "One tree shows both broad families and finer groups.",
          "Several cuts can look plausible. A tree also forms in noise.",
          "Compare the cuts at two and five groups with the chemical profiles."
        ],
        [
          "Preprocessing",
          "Autoscaling puts different units on the same scale.",
          "Raw units can dominate. Scaling can amplify noise.",
          "Check units, outliers and signal quality before choosing a scale."
        ],
        [
          "Linkage",
          "The merge rule can favour connected or compact groups.",
          "Single linkage can form chains. An early merge cannot be undone.",
          "Compare average and complete linkage. Use Euclidean geometry for Ward."
        ],
        [
          "Stability",
          "You can trace each merge back to the samples.",
          "Small changes in the data can move whole branches.",
          "Repeat the analysis on subsamples. Which samples stay together?"
        ]
      ],
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "18",
      "position": 27
    },
    {
      "title": "K-means clustering",
      "body": "We choose how many groups to look for. The algorithm learns which samples belong together.",
      "source": "",
      "takeaway": "",
      "stepKey": "",
      "section": "Multivariate Statistics I   /   Part 2",
      "visual": "chapter",
      "notes": "105–106 min. K-means is unsupervised. The chosen number k is a setting. No training labels are supplied.",
      "category": "cd:ChapterSlide",
      "categoryLabel": "Chapter slide",
      "route": "kmeans",
      "position": 28
    },
    {
      "title": "Can we find five groups in the same 100 samples?",
      "body": "Return to the original 100 water profiles and shuffle the rows. Each row keeps its ten z-scores. We choose k = 5 and supply no group labels.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "heatmap",
      "section": "K-means on the water profiles",
      "visual": "walkthrough",
      "notes": "106–114 min. Return to the 100 water samples. Shuffle the rows once, preserving IDs and all ten z-scores. Replay the same draw of five distinct starting rows, numbered 027, 077, 046, 051 and 091. Follow sample 005 over the nine passes. Only the choice of initial centres changes the fit. Changing the order of the rows makes the sorting visible.",
      "notation": "$Z$ contains 100 real sample profiles $\\mathbf z_i$ with ten unitless z-scores $z_{ij}$ each. $k$ counts centres. $\\mu_{cj}$ is coordinate $j$ of centre $c$. Superscripts in parentheses count updates, starting at zero. $d_{ic}$ is the square root of the sum of ten squared coordinate gaps. To update a centre, divide each column total by its group size. WSS sums the squared distances to assigned centres. Arrows compare passes and $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "Draw five different rows at random",
          "body": "Copy each selected row into the centre table. Each starting centre has ten coordinates, one z-score for each measurement.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "seeds"
        },
        {
          "title": "How far is each sample from each centre?",
          "body": "Use all ten coordinates to calculate five Euclidean distances per row. Each starting sample has distance zero to its own centre. Inspect any row to see its values.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "distances"
        },
        {
          "title": "The smallest distance assigns each sample",
          "body": "Read across a row and mark its smallest entry. That column gives the sample’s group. Each of the 100 rows belongs to exactly one group.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "assign"
        },
        {
          "title": "Replace each centre with its group mean",
          "body": "Within a group, average the nitrate z-scores. Do the same for the other nine columns. The resulting profile can lie between the measured samples.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "update"
        },
        {
          "title": "Pass 2 moves 35 samples to new groups",
          "body": "Read each row from left to right. The stripe on the left shows its previous group. The coloured cell on the right shows its new group. Sample 005 moves from C4 to C3.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass2"
        },
        {
          "title": "Pass 3 moves another 26 samples",
          "body": "Regroup the rows and recalculate all 500 distances. Sample 005 stays in C3. Other rows change, so the five centres still need an update.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass3"
        },
        {
          "title": "Pass 4 puts sample 005 close to a boundary",
          "body": "The distances to C3 and C5 are almost equal. C5 wins by a narrow margin. Even a small movement of a centre can change a sample’s assignment.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass4"
        },
        {
          "title": "Pass 5 brings sample 005 back to C4",
          "body": "Read across sample 005. The stripe shows its old group C5. The smallest distance, 2.45, puts it in C4. Fourteen samples change groups in this round.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass5"
        },
        {
          "title": "Pass 6 moves five samples from C5 to C4",
          "body": "The first three groups keep all their members. Only the means of C4 and C5 change. Have we nearly finished?",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass6"
        },
        {
          "title": "Pass 7 moves nine samples",
          "body": "More samples change groups than in the previous round. The sum of squared distances still falls. Sample 005 returns to C5.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass7"
        },
        {
          "title": "Pass 8 moves just two samples",
          "body": "Two samples move from C5 to C4. All five groups now have 20 members. Equal group sizes tell us nothing about convergence. We must check the distances again.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass8"
        },
        {
          "title": "Pass 9 leaves all five centres unchanged",
          "body": "All 100 assignments stay the same. The means stay in place, so we stop. Other starts can give different results. Compare several starts in practice.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "stable"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-table",
      "position": 29
    },
    {
      "title": "What does K-means do in two dimensions?",
      "body": "Here we use 54 new samples with two measurements each. Each point keeps its sample ID and coordinates. Choose k and watch the centres move.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "points",
      "section": "K-means in two dimensions",
      "visual": "walkthrough",
      "notes": "114–121 min. This second simulated data set has only two variables on the same scale. The points stay fixed. Only centre coordinates and group assignments change. Compare k = 2, 3 and 5 on the last frame. Use a fixed shuffle. The first k of the same six randomly selected rows initialise the centres. Each fit takes six passes, including the final stability check.",
      "notation": "$S_i$ is sample $i$ at coordinates $(x,y)$ in arbitrary units. $C_j$ is centre $j$ of $k$, $d$ is straight-line distance and $n_j$ counts assigned points. The sum of group sizes is 54. An assignment arrow replaces the centre by the coordinate means $\\bar x_j,\\bar y_j$. WSS sums squared distances to assigned centres in squared coordinate units. $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "Place one centre on each selected sample",
          "body": "The numbers identify the starting centres. Each one begins at the coordinates of a randomly chosen sample.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "seeds"
        },
        {
          "title": "Which centre is closest to the marked point?",
          "body": "Measure the straight-line distance from the marked sample to each centre. Compare the lengths of the lines with the numbers in the table.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "distances"
        },
        {
          "title": "Colour each point by its nearest centre",
          "body": "Repeat the comparison for every point. The colours show the first assignment. The sample coordinates stay fixed.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "assign"
        },
        {
          "title": "Move the centres to the new means",
          "body": "Average x and y separately for each colour. Watch the numbered centres move to those coordinates. A point may now be closer to a different centre.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "update"
        },
        {
          "title": "Pass 2 checks every point again",
          "body": "Rings mark the points that change groups. Watch their colours change first. Then the numbered centres move to the updated means.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass2"
        },
        {
          "title": "Pass 3 uses the latest group means",
          "body": "Each reassignment can shift the boundary for other samples. Compare the number of points that moved with the drop in WSS.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass3"
        },
        {
          "title": "Pass 4 can change the picture",
          "body": "With three centres, follow sample 16 as it changes groups. Compare the movements with the result for a different k.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass4"
        },
        {
          "title": "Pass 5 updates the centres again",
          "body": "Even one point can shift a group mean. Watch which centres move and which stay in place.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass5"
        },
        {
          "title": "Pass 6 confirms convergence",
          "body": "Every sample is still closest to its current centre. The assignments and means stay fixed, and the WSS stays the same.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "pass6"
        },
        {
          "title": "How does the result depend on k?",
          "body": "Each shaded region belongs to the nearest centre. Change k from two to three and then to five. Which samples stay together? Which change neighbours?",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "stable"
        }
      ],
      "category": "cd:ExplorationSlide",
      "categoryLabel": "Exploration",
      "route": "kmeans-scatter",
      "position": 30
    },
    {
      "title": "What does the within-cluster sum of squares measure?",
      "body": "Take five new nitrate readings and represent them by their mean, 5 mg/L. A is 4 mg/L away, so it contributes 16. WSS sums all five squared errors.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "one",
      "section": "How well do the centres represent the samples?",
      "visual": "walkthrough",
      "notes": "121–123 min. Use a fresh five-sample example. Each dot is a nitrate reading and its horizontal line is the fitted mean. Ask what error we make if we replace every reading by its mean. Squaring prevents positive and negative differences from cancelling. Both initialisations converge to different two-group solutions with equal WSS. Ask the class to follow C.",
      "notation": "$k$ counts centres and $W_k$ is the within-cluster sum of squares (WSS). Each summand is one nitrate reading minus its own group mean, squared. The five readings are in mg/L and $W_k$ in $(\\mathrm{mg/L})^2$.",
      "steps": [
        {
          "title": "How much closer are two centres?",
          "body": "Start at B and E. K-means gives ABC a mean of 3 and DE a mean of 8. The squared error falls from 40 to 10.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "two"
        },
        {
          "title": "Same WSS. Did we find the same groups?",
          "body": "Start at A and D instead. C now joins D and E. The new means are 2 and 7, yet the total error is still 10.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "shift"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-test",
      "position": 31
    },
    {
      "title": "Which pairs stay together?",
      "body": "Ask the same question in each fit. Are A and B together? Both say yes. For AC the answers differ. For AD both say no, which also counts as agreement.",
      "source": "https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8415.pdf#page=144",
      "takeaway": "",
      "stepKey": "pairs",
      "section": "Do the same samples stay together?",
      "visual": "walkthrough",
      "notes": "123–127 min. Compare fits by pairs, so renumbering groups has no effect. Fix ABC and DE and count agreements with the other fit. Each row in the chance table is a possible allocation with the same group sizes, not a fresh K-means run. The two samples in the first column determine the other three. All ten allocations are equally likely under this reference. The adjusted Rand index can be negative for agreement below chance. See Hubert and Arabie (1985), doi 10.1007/BF01908075.",
      "notation": "$\\binom{5}{2}$ counts distinct unordered pairs of five samples. Dividing by two removes reversed duplicates. The Rand index (RI) is the fraction of pairs on which both fits agree. Expected RI averages over all splits with the same group sizes. The adjusted Rand index (ARI) divides the observed gain above that expectation by the gain for perfect agreement (RI of 1). Both indices are unitless.",
      "steps": [
        {
          "title": "How often do the two fits agree?",
          "body": "Five samples give ten distinct pairs. Six pairs get the same answer in both fits. The four disagreements all involve C.",
          "source": "https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8415.pdf#page=144",
          "takeaway": "",
          "stepKey": "rand"
        },
        {
          "title": "How many matches would we expect by chance?",
          "body": "Keep fit 1 fixed. Rows show the ten equally likely splits into groups of two and three. Columns on the right show sample pairs. A tick means agreement with fit 1.",
          "source": "https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8415.pdf#page=144",
          "takeaway": "",
          "stepKey": "chance"
        },
        {
          "title": "How much better than chance is six out of ten?",
          "body": "We gained 0.8 matches above chance. Perfect agreement would gain 4.8. The adjusted Rand index (ARI) gives us one sixth of that possible gain.",
          "source": "https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8415.pdf#page=144",
          "takeaway": "",
          "stepKey": "adjust"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-ari",
      "position": 32
    },
    {
      "title": "Why can’t we just minimise WSS?",
      "body": "Two means remove 30 units of squared error. Five means remove all 40, but then each sample has its own group. How much improvement justifies another mean?",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "cost",
      "section": "How much is an extra centre worth?",
      "visual": "walkthrough",
      "notes": "127–130 min. For one variable and fixed membership, the common-mean model is nested in the model with separate group means. Imposing equal means removes k − 1 parameters. With n samples the group model has n − k residual degrees of freedom. CH is exactly that F ratio for this one variable. For several variables it uses sums of squared Euclidean distances across variables. Compare every k with one centre. Independently fitted partitions for k and k + 1 need not be nested. Optimising memberships on the same measurements invalidates ordinary ANOVA p-values. See Caliński and Harabasz (1974), doi 10.1080/03610927408827101, and Chen and Witten (2023), JMLR 24(152).",
      "notation": "$n$ counts samples and $k$ counts groups. $W_1$ and $W_k$ are sums of squared deviations from the overall mean and the respective group means, in squared concentration units. $W_1-W_k$ measures the reduction in error. The Calinski–Harabasz score (CH) divides the reduction per added group by the residual error per remaining degree of freedom. It is unitless and requires $1<k<n$ and $W_k>0$.",
      "steps": [
        {
          "title": "How does the ANOVA F ratio help us compare fits?",
          "body": "For one variable and fixed groups, CH equals the ANOVA F ratio for one mean versus k means. K-means chooses groups from the data, so a standard F-test p-value would be misleading.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "ratio"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-splits",
      "position": 33
    },
    {
      "title": "Back to 100 water samples. What changes with the start?",
      "body": "For each k from 1 to 10, try 50 starts. WSS now adds up squared gaps across all ten autoscaled measurements. Each dot shows one fit with three centres.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "fit3",
      "section": "Two levels of structure in the water samples",
      "visual": "walkthrough",
      "notes": "130–135 min. Use the same 100 autoscaled water profiles for both methods. At each k, keep the fit with the lowest WSS from 50 starts. Compare all 1225 pairs of starts for the mean ARI. The repeat count asks how often a start finds exactly the best grouping. For each of 50 searches, draw ten distinct sample rows at random. For each k from 2 to 10, use the first k rows of that same draw as the starting centres. The final groups can differ freely across k. Award one win to the highest CH in each search. Each bar uses all 50 searches as the denominator. For the median, keep only the CH scores from searches that k won. Omit k with zero wins. The two leading candidates have similar winning scores. Distinguish winning 32 comparisons from reproducing the same split in 47 starts at a fixed k of 2. Return to the two cuts in the average-linkage dendrogram. At each cut, the best K-means fit groups the same samples together as HCA, even if the labels differ. Show the 40 and 60 samples first, then the split into two and three smaller groups. This agreement describes our example. K-means need not give nested groups in general.",
      "notation": "$W_{k,r}$ is the within-cluster sum of squares at group count $k$ and start $r$. $W_k$ is the smallest among 50 starts. CH divides the error reduction from $W_1$ per added group by residual WSS per remaining degree of freedom for 100 samples. The adjusted Rand index (ARI) compares membership decisions corrected for chance. $\\binom{50}{2}$ counts pairs of fits. Win rates compare one start per candidate in each of 50 searches. Repeat rates count matches to one partition at fixed $k$. Quantities are unitless. $\\approx$ marks rounding.",
      "steps": [
        {
          "title": "How much error does each new centre remove?",
          "body": "We now refit K-means for each k. Earlier we cut one HCA tree. The best WSS drops by about 97 from four to five centres and by only 23 from five to six.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "wss"
        },
        {
          "title": "Which groups survive a change of starting points?",
          "body": "For each k, average the ARI across all pairs of fits. The last column counts exact repeats of the best split. We get 47 of 50 for k = 2 and 16 of 50 for k = 5.",
          "source": "https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8415.pdf#page=144",
          "takeaway": "",
          "stepKey": "stability"
        },
        {
          "title": "Where does the CH score peak?",
          "body": "For each k, score the fit with the lowest WSS across 50 starts. Two and five centres give nearly identical CH scores. Both are worth exploring.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "scan"
        },
        {
          "title": "How much does one start matter?",
          "body": "In each round, draw ten different rows at random. For k = 2 to 10, start from the first k rows of that draw. The highest CH wins. Two centres win 32 rounds, five win 16.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "oneStart"
        },
        {
          "title": "Do we see the same two families as in HCA?",
          "body": "Two centres won 32 rounds against other choices of k. Now hold k at 2. In 47 of 50 starts, K-means matches the HCA split into 40 and 60 samples.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "families"
        },
        {
          "title": "HCA and K-means agree at both levels",
          "body": "Both choices score almost equally well. Two families are more stable across starts. Five groups show finer detail. Here the best K-means fit matches HCA at each level.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "choice"
        }
      ],
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "kmeans-count",
      "position": 34
    }
  ],
  "signals": [
    {
      "label": "P",
      "values": [
        1.0,
        1.0,
        4.0
      ]
    },
    {
      "label": "Q",
      "values": [
        5.0,
        5.0,
        4.0
      ]
    },
    {
      "label": "R",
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
