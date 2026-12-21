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
      "title": "Euclidean distance puts Q closer to P",
      "body": "The diagonal from P to Q is shorter than the two legs we walked before.\nA and R differ along only one axis. Their distance stays at 6.",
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
      "title": "Which spectrum is closer to P?",
      "body": "Keep the three spectra fixed. Channel 3 reads 4 for P, Q and R.\nManhattan favours R, while Euclidean distance favours Q. Only the distance rule changes.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/matrdist.htm",
      "takeaway": "",
      "stepKey": "spectra",
      "section": "Distances",
      "visual": "distance-comparison",
      "notes": "30–33 min. First change only the distance rule for P, Q and R. Then switch to a different data set, water samples A, B and C. Finally keep the water data fixed and vary only the units. Mixed-unit raw distances show how the numerical scale weights each variable. Compare within each row.",
      "steps": [
        {
          "title": "Back to the water samples. Is B or C closer to A?",
          "body": "We switch from spectra P, Q and R to water samples A, B and C. Sulfate is a new measurement with values of 16, 18 and 17 mg/L.\nChloride differs by 24 mg/L for A–B and 9 mg/L for A–C. All four rules put C closer to A.",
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
      "body": "Use nitrate and chloride in mg/L for water samples A to D. Each cell gives the Euclidean distance between two samples.\nRead B–D and D–B. They agree because distance is symmetric. Each sample has zero distance to itself.",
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
      "body": "Read nitrate and chloride for the same four water samples. Each sample has zero distance to itself, so we can fill the diagonal first.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "diagonal",
      "section": "Agglomerative HCA",
      "visual": "walkthrough",
      "notes": "41–60 min. Rebuild the same matrix from water samples A to D. Ask students to predict each result before advancing. After the first bridge calculate the two new distances together. Average linkage gives equal weight to each original cross-pair. Keep full precision until display. Trace the second bridge and the last average, then ask why the algorithm stops at a single zero.",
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
      "source": "",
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
      "source": "",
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
      "source": "",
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
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "families",
      "section": "How many clusters?",
      "visual": "walkthrough",
      "notes": "68–70 min. Let students propose a cut. Both levels are meaningful in this simulation. The broad split identifies two chemical families. The lower cut separates five profiles. Group size is unrelated to vertical height. The spread shown is the root mean squared distance to each group centroid in z units.",
      "steps": [
        {
          "title": "A lower cut separates five water profiles",
          "body": "Follow the same two branches down. The first splits into two groups and the second into three. Each group contains 20 samples. Which cuts give us useful information?",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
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
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=920918#page=7",
      "takeaway": "",
      "stepKey": "profile",
      "section": "Choosing a cut",
      "visual": "walkthrough",
      "notes": "70–74 min. Start with sample 001. Each column has its own mean and sample standard deviation. At k = 1 the centre is the zero vector because the columns are centred. At higher k, take column means within each group. WSS sums the squared distances across all 100 samples. These are cuts of the same average-linkage tree. A bend is a visual heuristic.",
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
          "body": "After the next split, each group has its own mean for each variable. Average the z-scores of the n samples in that group. The centre of the group that did not split stays the same.",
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
      "body": "Read merge heights from the top down, starting at h₁. Rank the gaps between consecutive heights by width. A wider gap means more places to cut while keeping the same groups.",
      "source": "https://www.nist.gov/system/files/documents/mml/8-3_TDegen_APD_IV.pdf#page=16",
      "takeaway": "",
      "stepKey": "start",
      "section": "Choosing a cut",
      "visual": "walkthrough",
      "notes": "74–77 min. Compare the absolute gaps between consecutive merge heights for every k from 2 to 99. The widest is the first candidate. The runner-up gives a finer alternative here. The workshop reference discusses a related relative-gap criterion. No universal significance threshold is implied. A midpoint is a convenient choice within a gap, not its width.",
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
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "average",
      "section": "Linkage rules",
      "visual": "walkthrough",
      "notes": "77–82 min. All four trees use the same seven points. Compare the next merge after ABC, DE and FG have formed. Begin with average linkage. Minimum and single mean the same thing, as do maximum and complete. In the Ward tree, height is the increase in WSS.",
      "steps": [
        {
          "title": "Single linkage uses the minimum distance",
          "body": "Keep the same points and groups. C and F are the closest neighbours across groups, so one short link now joins ABC to FG.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "single"
        },
        {
          "title": "Complete linkage uses the maximum distance",
          "body": "For each candidate merge, find the largest distance across the two groups. Choose the smallest of these maxima. DE now joins FG.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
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
          "body": "Compare each pair of columns across all 100 samples. Build a second tree above the heatmap and move entire columns together. Every cell keeps its original value.",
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
      "body": "In a new simulation, all ten measurements vary by group. Every pair from the same group is closer than any pair from different groups. The five colours show the known groups.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "signal",
      "section": "Noise and similarity",
      "visual": "walkthrough",
      "notes": "86–89 min. Use the same sample identities and simulated group labels. For this controlled variant replace conductivity and iron with simulated sodium and calcium. Keep all ten informative readings fixed and add 90 independent noise channels. Scale each column to unit variance. The known groups are used only to check the results. The nearest-neighbour count describes this simulation, not an accuracy estimate for future samples. Feature selection requires separate evidence.",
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
          "body": "Sample 001 belongs to group 1. Its nearest neighbour changes from 041 in group 1 to 090 in group 5. A heatmap can suggest patterns, but it cannot reliably pick out the ten signals.",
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
      "body": "We shuffle all 100 rows and keep each sample’s ten z-scores together. We set k = 5. K-means is unsupervised because we supply no group labels.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "heatmap",
      "section": "K-means on the water profiles",
      "visual": "walkthrough",
      "notes": "106–114 min. Return to the 100 water samples. Shuffle the rows once, preserving IDs and all ten z-scores. Replay the same draw of five distinct starting rows, numbered 027, 077, 046, 051 and 091. Follow sample 005 over the nine passes. Only the choice of initial centres changes the fit. Changing the order of the rows makes the sorting visible.",
      "steps": [
        {
          "title": "Draw five different rows at random",
          "body": "Copy each selected row into the centre table. Each starting centre has ten coordinates, one z-score for each measurement.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "seeds"
        },
        {
          "title": "How far is each sample from each centre?",
          "body": "Use all ten coordinates to calculate five Euclidean distances per row. Each starting sample has distance zero to its own centre. Inspect any row to see its values.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "distances"
        },
        {
          "title": "The smallest distance assigns each sample",
          "body": "Read across a row and mark its smallest entry. That column gives the sample’s group. Each of the 100 rows belongs to exactly one group.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "assign"
        },
        {
          "title": "Replace each centre with its group mean",
          "body": "Within a group, average the nitrate z-scores. Do the same for the other nine columns. The resulting profile can lie between the measured samples.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "update"
        },
        {
          "title": "Pass 2 moves 35 samples to new groups",
          "body": "Read each row from left to right. The stripe on the left shows its previous group. The coloured cell on the right shows its new group. Sample 005 moves from C4 to C3.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass2"
        },
        {
          "title": "Pass 3 moves another 26 samples",
          "body": "Regroup the rows and recalculate all 500 distances. Sample 005 stays in C3. Other rows change, so the five centres still need an update.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass3"
        },
        {
          "title": "Pass 4 puts sample 005 close to a boundary",
          "body": "The distances to C3 and C5 are almost equal. C5 wins by a narrow margin. Even a small movement of a centre can change a sample’s assignment.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass4"
        },
        {
          "title": "Pass 5 brings sample 005 back to C4",
          "body": "Recalculate the distances using the latest means. C4 now lies closer to sample 005 than C5 does. Fourteen samples change groups in this round.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass5"
        },
        {
          "title": "Pass 6 moves five samples from C5 to C4",
          "body": "The first three groups keep all their members. Only the means of C4 and C5 change. Have we nearly finished?",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass6"
        },
        {
          "title": "Pass 7 moves nine samples",
          "body": "More samples change groups than in the previous round. The sum of squared distances still falls. Sample 005 returns to C5.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass7"
        },
        {
          "title": "Pass 8 moves just two samples",
          "body": "Two samples move from C5 to C4. All five groups now have 20 members. Equal group sizes tell us nothing about convergence. We must check the distances again.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass8"
        },
        {
          "title": "Pass 9 leaves all five centres unchanged",
          "body": "All 100 assignments stay the same. The means stay in place, so we stop. Other starts can give different results. Compare several starts in practice.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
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
      "body": "Shuffle the 54 rows. Each point keeps its two measurements and its sample ID. Choose k and watch the same points throughout the calculation.",
      "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
      "takeaway": "",
      "stepKey": "points",
      "section": "K-means in two dimensions",
      "visual": "walkthrough",
      "notes": "114–121 min. This second simulated data set has only two variables on the same scale. The points stay fixed. Only centre coordinates and group assignments change. Compare k = 2, 3 and 5 on the last frame. Use a fixed shuffle. The first k of the same six randomly selected rows initialise the centres. Each fit takes six passes, including the final stability check.",
      "steps": [
        {
          "title": "Place one centre on each selected sample",
          "body": "The numbers identify the starting centres. Each one begins at the coordinates of a randomly chosen sample.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "seeds"
        },
        {
          "title": "Which centre is closest to the marked point?",
          "body": "Measure the straight-line distance from the marked sample to each centre. Compare the lengths of the lines with the numbers in the table.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "distances"
        },
        {
          "title": "Colour each point by its nearest centre",
          "body": "Repeat the comparison for every point. The colours show the first assignment. The sample coordinates stay fixed.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "assign"
        },
        {
          "title": "Move the centres to the new means",
          "body": "Average x and y separately for each colour. Watch the numbered centres move to those coordinates. A point may now be closer to a different centre.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "update"
        },
        {
          "title": "Pass 2 checks every point again",
          "body": "Rings mark the points that change groups. Watch their colours change first. Then the numbered centres move to the updated means.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass2"
        },
        {
          "title": "Pass 3 uses the latest group means",
          "body": "Each reassignment can shift the boundary for other samples. Compare the number of points that moved with the drop in WSS.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass3"
        },
        {
          "title": "Pass 4 can change the picture",
          "body": "With three centres, follow sample 16 as it changes groups. Compare the movements with the result for a different k.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass4"
        },
        {
          "title": "Pass 5 makes a smaller adjustment",
          "body": "Even one point can shift a group mean. Watch which centres move and which stay in place.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass5"
        },
        {
          "title": "Pass 6 confirms convergence",
          "body": "Every sample is still closest to its current centre. The assignments and means stay fixed, and the WSS stays the same.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "pass6"
        },
        {
          "title": "How does the result depend on k?",
          "body": "Each shaded region belongs to the nearest centre. Change k from two to three and then to five. Which groups split? Which points stay together?",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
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
      "title": "How many groups would we find without labels?",
      "body": "Start with one mean profile for all 100 samples. Each autoscaled variable contributes 99 to the within-cluster sum of squares (WSS). We will fit k = 1 to 10, with 50 starts at each k.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "baseline",
      "section": "How starting centres affect the fit",
      "visual": "walkthrough",
      "notes": "121–126 min. Ask the class to set aside the HCA result. Define the rule before looking at the scores. Compare k = 1 to 10 on all ten autoscaled measurements. For the global check use the maximum CH for k = 2 to 10 under a one-cloud model, with alpha 0.05. Keep k = 1 unless this reference is rejected. Otherwise take the largest CH, choosing smaller k on an exact tie. Give each k the same 50 reproducible starts. Each start draws distinct rows, with a matching prefix across k. Use only the measurements. The demonstrations of starts 1 and 3 allow us to compare memberships without knowing the source groups. For ARI count pairs together in both fits, subtract chance agreement under fixed group sizes, then divide by the maximum above chance. ARI can be negative. Average all 1225 run pairs per k, excluding the trivial one-group solution. Exact repeats of the best grouping are stricter than high ARI. See Kuncheva and Vetrov (2006), doi 10.1109/TPAMI.2006.226.",
      "steps": [
        {
          "title": "Two starts can swap group numbers",
          "body": "Fit two centres from two different sets of starting samples. Follow the bands. All 60 samples on one side and all 40 on the other stay together. The group numbers swap.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957665#page=31",
          "takeaway": "",
          "stepKey": "swap"
        },
        {
          "title": "How often do two centres give the same answer?",
          "body": "Run K-means to convergence from 50 sets of randomly chosen rows. Keep the lowest WSS. Count how often the same samples end up together, even if the group numbers change.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit2"
        },
        {
          "title": "At three centres the memberships change",
          "body": "Compare starts 1 and 3 again. This time one group splits and two others merge. The adjusted Rand index (ARI) measures agreement after allowing for chance.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957665#page=31",
          "takeaway": "",
          "stepKey": "change"
        },
        {
          "title": "How much does the start matter at k = 3?",
          "body": "Follow the lowest WSS as each run finishes. Start 7 improves on the first six. Only 12 of the 50 starts reach the same best grouping.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit3"
        },
        {
          "title": "Try four centres across the same 50 starts",
          "body": "Each dot is the final WSS of one run. The lowest line tells us how compact the best fit is. The spread of the dots shows how much the starting samples matter.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit4"
        },
        {
          "title": "Do more centres always make the fit less stable?",
          "body": "Five centres reproduce the best grouping more often than four. Compare the last column. A single run could still give a much higher WSS.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit5"
        },
        {
          "title": "What changes with a sixth centre?",
          "body": "The minimum WSS falls again. Only four starts reach that same best grouping. A smaller WSS and repeatable membership answer different questions.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit6"
        },
        {
          "title": "Repeat the search at seven centres",
          "body": "Let every sample move to its nearest centre at every iteration. Each fit starts from the original measurements, so the seven groups need no labels from the six-group fit.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit7"
        },
        {
          "title": "Several fits can have almost the same WSS",
          "body": "At eight centres the best grouping appears only once. Similar WSS values can hide differences in membership. Which samples still stay together?",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit8"
        },
        {
          "title": "Nine centres give another drop in WSS",
          "body": "The table keeps the smallest and largest WSS across starts. A single starting configuration could give a misleading result.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit9"
        },
        {
          "title": "Ten centres complete the search",
          "body": "We now have 500 fits. A centre can move closer to a few samples when we add more centres. The smallest WSS alone gives us little reason to stop.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "fit10"
        },
        {
          "title": "Which memberships survive a change of start?",
          "body": "Compare all pairs of starts at the same k. Average their ARI. Two centres give the most consistent memberships here. To assess stability on new samples we would need to resample or repeat the study.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957665#page=31",
          "takeaway": "",
          "stepKey": "stability"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-test",
      "position": 31
    },
    {
      "title": "How much does each extra centre save?",
      "body": "Compare the best fit at each k. The fifth centre reduces WSS by about 97. The sixth saves about 23. How can we weigh this gain against the cost of fitting more centres?",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
      "takeaway": "",
      "stepKey": "wss",
      "section": "A global comparison of model sizes",
      "visual": "walkthrough",
      "notes": "126–131 min. WSS is the sum of squared Euclidean distances to the fitted means. B = W₁ − Wₖ is the sum of squared distances from centres to the grand mean, weighted by group size. The Caliński–Harabasz variance ratio uses k − 1 and n − k, exactly the terms in the one-way ANOVA analogy. k = 1 has no between-group degrees of freedom. Compare all nine eligible scores, including later rises. Learned memberships invalidate ordinary F critical values. See Caliński and Harabasz (1974), doi 10.1080/03610927408827101, and Chen and Witten (2023), JMLR 24(152). For each single-start search use the corresponding start at every k. Frequency of winning with one start is a diagnostic of the optimisation, not a vote on the number of groups.",
      "steps": [
        {
          "title": "How does the ANOVA idea apply here?",
          "body": "Subtract the remaining WSS from the original total. Divide the between-group and within-group sums by their degrees of freedom. Their ratio is the Caliński–Harabasz index (CH).",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "ratio"
        },
        {
          "title": "When would we keep just one centre?",
          "body": "Extra centres must explain more variation to keep the same CH score. At k = 1 the ratio is undefined. We keep one centre unless our highest score exceeds what we would expect from a single Gaussian population.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "rule"
        },
        {
          "title": "Would we stop after the score falls at three?",
          "body": "A high CH means the centres are far apart relative to the spread inside groups. Two centres beat three. We still have seven candidates to check.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "early"
        },
        {
          "title": "Which k has the highest pseudo-F score?",
          "body": "The score rises again and peaks at five, just above two. K-means chose these memberships from the same data, so an ordinary F table cannot give us a valid p-value.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "scan"
        },
        {
          "title": "Could one starting set change our choice?",
          "body": "Take one start at every k and record which k wins. Repeat this 50 times. Now compare with the curve obtained by keeping the lowest WSS across all starts at each k.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=915933#page=36",
          "takeaway": "",
          "stepKey": "oneStart"
        }
      ],
      "category": "cd:WorkedCalculationSlide",
      "categoryLabel": "Worked calculation",
      "route": "kmeans-splits",
      "position": 32
    },
    {
      "title": "How large could the best score be in one cloud?",
      "body": "Simulate 199 data sets with ten independent normal variables. Autoscale each one. Repeat all 50 starts at every k and save the largest CH from each search. This includes the effect of trying several k values.",
      "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
      "takeaway": "",
      "stepKey": "reference",
      "section": "Checking the global result",
      "visual": "walkthrough",
      "notes": "131–135 min. The teaching rule uses a Monte Carlo test of the maximum CH against one explicitly specified reference. Assume independent samples with ten independent Gaussian variables and standardise every data set separately. The coordinates come from one population under this null. Repeat the full scan, including the same 50 initialisations, in each of 199 reference data sets. For b simulated maxima at least as large as observed use (1 + b) / 200. This is a demonstration with preselected settings on simulated water profiles. Distinguish testing a reference distribution from estimating k. Rejection can also be caused by correlation or non-normality. A realistic null must represent such structure when it is expected. See Hennig and Lin (2015), doi 10.1007/s11222-015-9566-5, for the general approach. This example uses a fixed independent Gaussian null and a maximum CH statistic. The silhouette is a diagnostic only. Check robustness under resampling and chemical relevance on new samples.",
      "steps": [
        {
          "title": "Does the water result exceed the reference scores?",
          "body": "Count simulated maxima at least as large as ours. Include the observed search once in the rank. The p-value tests the assumed single cloud. It cannot establish how many groups exist.",
          "source": "https://www.itl.nist.gov/div898/handbook/prc/section1/prc131.htm",
          "takeaway": "",
          "stepKey": "global"
        },
        {
          "title": "Does sample 005 fit its assigned group?",
          "body": "Take the fit with the highest CH. Find the mean distance a from sample 005 to the other samples in its group. Then find b, the smallest mean distance to any other group.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "silhouette"
        },
        {
          "title": "Do the sample distances support the same choice?",
          "body": "Average the silhouettes of all 100 samples. Values near one indicate good separation. The mean is higher for two groups than for three and reaches its maximum at five.",
          "source": "https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/cluster.htm",
          "takeaway": "",
          "stepKey": "compare"
        },
        {
          "title": "How many water profiles would we report?",
          "body": "Keep one centre unless the global test rejects the reference at 5%. Otherwise choose the largest CH. Five wins narrowly. Two gives a more repeatable broad grouping, so check both on fresh samples.",
          "source": "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=957908#page=5",
          "takeaway": "",
          "stepKey": "choice"
        }
      ],
      "category": "cd:InterpretationSlide",
      "categoryLabel": "Interpretation",
      "route": "kmeans-count",
      "position": 33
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
