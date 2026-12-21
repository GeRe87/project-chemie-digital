import { chart, explain, svg, rect, text, line, element, motion, appear, trace,
  fmt, blend, ink, muted, teal, brick, surface, colours } from "./hca-analysis.js";
import { zSamples } from "./water100.js";
import { euclidean } from "./hca.js";
import { compareCounts, starts, tableFit } from "./kmeans-model.js";
import { assayComparison } from "./cluster-assay.js";

const indices = n => Array.from({length:n}, (_, i) => i);
const assay = assayComparison();
let models;
const estimates = () => models ??= compareCounts(zSamples, [2,3,4,5,6,7,8]);
const plot = (panels, title, detail, alt) => chart(panels, title, detail, 550, 375, alt);
function row(scene, fields, xs, y, colour = ink, size = 20) {
  fields.forEach((value,i) => text(scene, xs[i], y, value, colour, size));
}
function note(scene, value, colour = muted) {
  text(scene, 275, 348, value, colour, 18, "middle", 700);
}
function profileCosts(panels, moving) {
  const {final} = tableFit;
  for (const p of [1,10]) {
    const single = p === 1;
    const scene = plot(panels, single ? "ANOVA" : "K-means", single ? "One response" : "Ten measurements",
      "Each of five groups has " + p + " mean coordinates.");
    const dx = 410 / p;
    const at = j => 100 + dx * (j + .5);
    text(scene, 305, 32, single ? "Fitted value for each sample in the group" : "Centre coordinates on the z scale", ink, 19);
    indices(p).forEach(j => text(scene, at(j), 73, single ? "Mean response" : j+1, muted, 17));
    final.next.forEach((centre, i) => {
      const band = svg(scene, "g", {});
      const y = 110 + 43 * i;
      text(band, 58, y, "C" + (i + 1), ink, 21);
      indices(p).forEach(j => {
        const fill = single ? blend(teal, 18) : blend(centre[j] < 0 ? teal : brick, 10 + Math.abs(centre[j])*36);
        const tile = rect(band, at(j) - dx/2, y - 18, dx-3, 36, fill, 3);
        if (!single) svg(tile,"title",{},"Mean z = " + fmt(centre[j]));
      });
      if (single) text(band, at(0), y, "μ" + "₁₂₃₄₅"[i], ink, 23);
      if (moving) appear(band, i*220 + (single ? 0 : 650));
    });
    note(scene, single ? "5 groups × 1 response = 5 means" : "5 groups × 10 variables = 50 coordinates", teal);
  }
}

// Cross-tabulate two independently fitted partitions. Label numbers are local to each fit.
function crossing(panels, moving) {
  const [before, after] = estimates().slice(-2).map(m => m.fit.final);
  const scene = plot(panels, "Same 100 rows", "Number of samples", "Columns are the seven old groups. Rows are the eight new groups.");
  text(scene, 300, 24, "Old groups at k = 7", muted, 18);
  const xs = indices(7).map(i => 116 + 62 * i);
  row(scene, xs.map((_,i) => "C" + (i+1)), xs, 55);
  const counts = after.counts.map(() => before.counts.map(() => 0));
  before.assignment.forEach((g, i) => counts[after.assignment[i]][g]++);
  const j = counts.findIndex(vals => vals.filter(Boolean).length > 1);
  counts.forEach((values, i) => {
    const g = svg(scene, "g", {"data-new-group":i+1});
    const y = 89 + i * 32;
    text(g, 45, y, "C" + (i+1), i === j ? brick : ink, 18);
    xs.forEach((x, c) => {
      const value = values[c];
      rect(g, x-30, y-15, 60, 30, blend(i === j ? brick : teal, value ? 24 : 4), 2);
      if (value) text(g, x, y, value, i === j ? brick : ink, 19);
    });
    if (moving) appear(g, i * 90);
  });
  note(scene, "Each row is a new group at k = 8.");
  const details = plot(panels, "Where did the members come from?", "New C" + (j+1),
    "Two old groups both supply samples to this new group.");
  const parts = counts[j].map((n,i)=>({n,i})).filter(d=>d.n);
  let start = 47;
  parts.forEach(({n,i}, index) => {
    const hue = index ? brick : teal;
    const width = n * 456 / after.counts[j];
    const x = start + width / 2;
    const old = 143 + index*264;
    text(details, old, 60, "Old C" + (i+1), hue, 23);
    text(details, old, 94, n + " samples", ink, 20);
    const flow = svg(details, "path", {d:"M"+old+" 122 C"+old+" 180 "+x+" 154 "+x+" 226",
      fill:"none", stroke:blend(hue,55), "stroke-width":n*6});
    const block = rect(details, start, 229, width-2, 45, blend(hue,25), 3);
    const size = text(details, x, 251, n, ink, 22);
    if (moving) {
      trace(flow, 750+index*400, 700);
      [block,size].forEach(el => appear(el,1300+index*400));
    }
    start += width;
  });
  text(details, 275, 301, "New C" + (j+1) + " has " + after.counts[j] + " members", ink, 22);
  note(details, "A nested split keeps each child inside one parent.", brick);
}

function plannedGroups(panels, moving) {
  const scene = plot(panels, "Plan the test first", "100 samples", "Keep alkalinity out of clustering and fix one contrast before seeing the response.");
  [["01","Cluster the ten measurements","Save the five group labels."],
   ["02","Plan one comparison","Can C1 and C2 share one mean?"],
   ["03","Measure a separate response","Alkalinity in mg/L as CaCO₃"]].forEach(([n, label, detail], i) => {
    const g = svg(scene, "g", {});
    const y = 56 + 108*i;
    text(g, 49, y, n, teal, 29);
    text(g, 93, y-9, label, ink, 22, "start", 750);
    text(g, 93, y+23, detail, muted, 19, "start");
    if (i<2) line(g,30,y+56,520,y+56);
    if (moving) appear(g, i*450);
  });
  note(scene,"The extra lab result is simulated.");
  const diagram = plot(panels, "Two nested models", "Fixed labels", "C1 and C2 share a coefficient in the smaller model.");
  const x = i=>77+99*i;
  text(diagram, 275, 43, "Reduced model    /    4 means", ink, 22);
  text(diagram, 275, 295, "Full model    /    5 means", ink, 22);
  for (let i=0;i<5;i++) {
    const c = i<2 ? brick : teal;
    const cx = i<2 ? (x(0)+x(1))/2 : x(i);
    const path = line(diagram,cx,122,x(i),213,c,3);
    if (i!==1) {
      const w = i ? 87 : 186;
      rect(diagram,cx-w/2,76,w,48,blend(c,16),5);
      text(diagram,cx,100,i ? "C"+(i+1) : "C1 + C2",ink,20);
    }
    const g=svg(diagram,"g",{});
    rect(g,x(i)-43,211,87,48,blend(c,16),5);
    text(g,x(i),235,"C"+(i+1),ink,20);
    if (moving) {trace(path,1000,620);appear(g,1450);}
  }
  note(diagram,"The split uses one extra degree of freedom.",brick);
}

// The same points stay in place as the constraint on the first two means is released.
function responsePlot(panels, pooled, moving) {
  const {full, reduced, y} = assay;
  const scene = plot(panels, "Simulated alkalinity", "mg/L as CaCO₃", "Each point is one lab result. Vertical lines show residuals from the fitted mean.");
  const px = g => 107 + 94 * g, py = v => 294 - (v-70)*3.9;
  for (let v=70; v<=140; v+=10) {
    line(scene,57,py(v),535,py(v));
    text(scene,46,py(v),v,muted,17,"end");
  }
  full.members.forEach((members,g) => {
    const shared = reduced.means[reduced.assignment[members[0]]];
    const value = pooled ? shared : full.means[g];
    const target = py(value);
    const hue = g < 2 ? brick : teal;
    text(scene,px(g),315,"C"+(g+1),ink,18);
    members.forEach((i,j) => {
      const x = px(g) + (j-9.5)*4;
      const residual = line(scene,x,py(y[i]),x,target,blend(hue,43),1.8);
      const dot = svg(scene,"circle",{cx:x,cy:py(y[i]),r:3.6,fill:hue});
      svg(dot,"title",{},"Sample "+zSamples[i].label+"   "+fmt(y[i]));
      if (moving && pooled) { appear(dot,j*21);trace(residual,440+j*21,620); }
      if (moving && !pooled && g<2) {
        residual.style.transformOrigin=x+"px "+py(y[i])+"px";
        motion(residual,[{transform:"scaleY("+((py(shared)-py(y[i]))/(target-py(y[i])))+")"},{transform:"scaleY(1)"}],1100,220);
      }
    });
    const fit = line(scene,px(g)-43,target,px(g)+43,target,ink,4);
    if (pooled && !g) line(scene,px(0)+43,target,px(1)-43,target,ink,4);
    if (moving && !pooled && g<2) motion(fit,[{transform:"translateY("+(py(shared)-target)+"px)"},{transform:"none"}],1100,220);
  });
  note(scene,pooled ? "C1 and C2 share one fitted mean." : "Only the first two fitted means move.");
}

function meanTable(panels, pooled, moving) {
  const {reduced,full} = assay;
  const scene = plot(panels,"Fitted means", "Simulated response", "The reduced and full models have 96 and 95 residual degrees of freedom.");
  const xs = pooled ? [141,373] : [104,270,440];
  row(scene,pooled ? ["Samples","4 means"] : ["Samples","4 means","5 means"],xs,33,muted);
  full.means.forEach((v,i) => {
    const y = 81 + i*40;
    const g = svg(scene,"g",{});
    if (i<2) rect(g,20,y-19,510,38,blend(brick,12),2);
    row(g,["C"+(i+1),fmt(reduced.means[Math.max(0,i-1)]),...pooled?[]:[fmt(v)]],xs,y,i<2?brick:ink);
    if (moving) appear(g, (pooled?340:760)+i*120);
  });
  line(scene,20,269,530,269);
  row(scene,["SSE",fmt(reduced.sse),...pooled?[]:[fmt(full.sse)]],xs,297,ink,20);
  note(scene,pooled?"100 observations − 4 means = 96 residual df":"100 observations − 5 means = 95 residual df",teal);
}

function testArithmetic(panels,moving) {
  const {reduced,full,cost,gain,mse,f} = assay;
  const scene = plot(panels,"Extra sum of squares","One planned split","Divide the reduction in SSE per new parameter by the residual mean square.");
  const parts = [
    ["Gain per extra parameter","("+fmt(reduced.sse)+" − "+fmt(full.sse)+") / "+cost+" = "+fmt(gain/cost)],
    ["Residual variance",fmt(full.sse)+" / "+full.df+" = "+fmt(mse)],
    ["F ratio",fmt(gain/cost)+" / "+fmt(mse)+" ≈ "+fmt(f)]
  ];
  parts.forEach(([label,exp],i)=>{
    const g=svg(scene,"g",{});
    const y=49+i*103;
    text(g,32,y,label,i===2?brick:teal,21,"start",750);
    text(g,32,y+35,exp,ink,23,"start");
    if (i<2) line(g,32,y+66,514,y+66);
    if (moving) appear(g,i*800);
  });
  note(scene,"Numerator df = 1      /      Denominator df = 95");
}
function testDecision(panels,moving,verdict) {
  const {f,critical,full} = assay;
  const scene = plot(panels,"Test of equal means","α = 0.05","Observed F exceeds the 5% critical value for one and 95 degrees of freedom.");
  const x = v=>40 + v*36;
  const c=x(critical);
  text(scene,275,40,"H₀    C1 and C2 have the same mean",ink,22);
  rect(scene,40,103,c-40,94,blend(teal,10));
  rect(scene,c,103,x(13)-c,94,blend(brick,14));
  text(scene,(c+40)/2,126,"No rejection",teal,18);
  text(scene,(c+x(13))/2,126,"Reject H₀",brick,18);
  const marker = rect(scene,40,157,x(f)-40,21,brick,3);
  marker.dataset.statistic = fmt(f);
  marker.style.transformOrigin="40px 0";
  if (moving && !verdict) motion(marker,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],1400,1750);
  line(scene,c,95,c,201,ink,2.4).setAttribute("stroke-dasharray","5 4");
  text(scene,c,79,"Critical F = "+fmt(critical),ink,19);
  for(let i=0;i<13;i+=2) text(scene,x(i),218,i,muted,17);
  const result = text(scene,275,270,"Observed F = "+fmt(f)+" > "+fmt(critical),brick,24,"middle",750);
  const subtitle = text(scene,275,309,verdict ? "C2 exceeds C1 by "+fmt(full.means[1]-full.means[0])+" mg/L." : "Reject the shared mean at the 5% level.",ink,20);
  if (moving && !verdict) [result,subtitle].forEach(el=>appear(el,3020));
  note(scene,"This test concerns one response and one split.");
}

function testScene(host,panels,entry,moving) {
  const stage = entry.stepKey;
  const {full,reduced,f,gain} = assay;
  const explainTest = (label,eq)=>explain(host,entry,label,eq);
  if(stage==="parameters") {
    profileCosts(panels,moving);
    explainTest("One mean per group for a single response","y_i=\\mu_{g(i)}+\\varepsilon_i");
  } else if(stage==="crossing") {
    crossing(panels,moving);
    explainTest("Follow the highlighted row","10+3=13\\;\\text{samples}");
  } else if(stage==="plan") {
    plannedGroups(panels,moving);
    explainTest("Fix the labels before testing","H_0:\\;\\mu_1=\\mu_2\\qquad H_1:\\;\\mu_1\\ne\\mu_2");
  } else if(stage==="pooled" || stage==="split") {
    const pooled=stage==="pooled";
    responsePlot(panels,pooled,moving);
    meanTable(panels,pooled,moving);
    explainTest(pooled?"Reduced model":"Full model",pooled?
      "\\mathrm{SSE}=\\sum_i(y_i-\\hat y_i)^2":
      "\\Delta\\mathrm{SSE}="+fmt(reduced.sse)+"-"+fmt(full.sse)+"="+fmt(gain));
  } else if(stage==="test") {
    testArithmetic(panels,moving);
    testDecision(panels,moving,false);
    explainTest("Test the gain per degree of freedom","F=\\frac{(\\mathrm{SSE}_4-\\mathrm{SSE}_5)/(5-4)}{\\mathrm{SSE}_5/(100-5)}");
  } else {
    responsePlot(panels,false,false);
    testDecision(panels,moving,true);
    explainTest("Interpret the planned comparison","F_{\\rm obs}="+fmt(f)+"\\quad(p<0.05)");
  }
}

function countChart(panels,results,score,moving) {
  const values = results.map(m => score ? m.silhouette : m.fit.final.wss);
  const scene = plot(panels,score?"Mean silhouette":"Within-cluster sum of squares",
    score?"Higher is better":starts+" starts per k", values.map((v,i)=>results[i].k+" groups, "+fmt(v,3)).join(". "));
  const x = i=>77+69*i;
  const y = v=>score ? 293 - (v-.36)*1400 : 293 - v*.43;
  const ticks = score ? [.36,.40,.44,.48,.52] : [0,100,200,300,400,500];
  ticks.forEach(t=>{
    line(scene,56,y(t),526,y(t));
    text(scene,50,y(t),score?fmt(t):t,muted,16,"end");
  });
  line(scene,56,40,56,293,muted,1.3);
  const best = score ? values.indexOf(Math.max(...values)) : results.findIndex(m=>m.k===5);
  const shade=rect(scene,x(best)-26,32,52,261,blend(brick,12),2);
  if(moving) appear(shade,1550);
  values.forEach((v,i)=>{
    const colour=i===best ? brick : teal;
    text(scene,x(i),313,results[i].k,colour,19);
    if (i) {
      const curve=line(scene,x(i-1),y(values[i-1]),x(i),y(v),teal,3.8);
      if (moving) trace(curve,220*(i-1),240);
    }
    const group = svg(scene,"g",{"data-fit-k":results[i].k});
    svg(group,"circle",{cx:x(i),cy:y(v),r:6,fill:colour,stroke:surface,"stroke-width":1.5});
    text(group,x(i),y(v)-21,fmt(v,score?3:1),colour,18,"middle",750);
    if(moving) appear(group,i*220,220);
  });
  note(scene,"Number of clusters k");
}

function gainTable(panels,results,moving) {
  const scene=plot(panels,"Gain from one more centre","Drop in WSS","The reduction in WSS is much smaller after the fifth centre.");
  const xs=[94,264,438];
  row(scene,["Change","WSS drop","Relative drop"],xs,36,muted,19);
  results.slice(1).forEach(({k,fit},i)=>{
    const before=results[i].fit.final.wss;
    const gain=before-fit.final.wss;
    const g=svg(scene,"g",{});
    const y=85+43*i;
    if(k===5 || k===6) rect(g,16,y-20,518,40,blend(k===5?teal:brick,13),3);
    row(g,[(k-1)+" → "+k,fmt(gain,1),fmt(gain/before*100,1)+"%"],xs,y);
    if (moving) appear(g,250+220*i);
  });
  note(scene,"Relative to the previous WSS");
}

function oneSilhouette(panels,moving) {
  const {assignment,counts} = tableFit.final;
  const i=4, own=assignment[i];
  const distances=counts.map(()=>[]);
  zSamples.forEach((other,j)=>{
    if (j!==i) distances[assignment[j]].push(euclidean(zSamples[i].values,other.values));
  });
  const means=distances.map(ds=>ds.reduce((s,d)=>s+d,0)/ds.length);
  const a=means[own], b=Math.min(...means.filter((_,g)=>g!==own)), other=means.indexOf(b);
  const scene=plot(panels,"Distances from 005","99 other samples","Each dot is a sample distance. The vertical tick marks the mean.");
  const x=d=>66+59*d;
  for(let d=0;d<=7;d++) {
    line(scene,x(d),27,x(d),286);
    text(scene,x(d),307,d,muted,16);
  }
  distances.forEach((ds,g)=>{
    const band=svg(scene,"g",{});
    const y=51+g*52;
    const c=g===own ? teal : g===other ? brick : muted;
    text(band,31,y,"C"+(g+1),c,19);
    ds.forEach((d,j)=>svg(band,"circle",{cx:x(d),cy:y+((j%5)-2)*4,r:3.3,fill:c,opacity:.71}));
    line(band,x(means[g]),y-18,x(means[g]),y+18,ink,3.5);
    text(band,510,y,fmt(means[g]),c,18);
    if (moving) appear(band,g===own?0:400+230*g);
  });
  note(scene,"Ticks show mean distances to group members.");
  const details=plot(panels,"Silhouette of 005","k = 5","Compare the mean distance within C5 with the lowest mean to another group.");
  const s=(b-a)/Math.max(a,b);
  [[a,"a","Own group C"+(own+1),teal],[b,"b","Nearest other group C"+(other+1),brick]].forEach(([v,symbol,label,c],j)=>{
    const y=45+110*j;
    text(details,32,y,label,c,21,"start");
    text(details,513,y,symbol+" = "+fmt(v),c,21,"end");
    const bar=rect(details,32,y+26,84*v,22,c,4);
    bar.style.transformOrigin="32px 0";
    if(moving) motion(bar,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],650,460+700*j);
  });
  const answer=text(details,275,277,"s(005) = "+fmt(s,3),teal,26);
  if(moving) appear(answer,1850);
  note(details,"005 is closer on average to its own group.");
}

export function drawValidation(host,entry,moving) {
  const panels = element(host,"div","walk-panels");
  if (entry.route==="kmeans-test") return testScene(host,panels,entry,moving);
  const results=estimates();
  const score=k=>fmt(results.find(model=>model.k===k).silhouette,3);
  switch(entry.stepKey) {
    case "wss":
      countChart(panels,results,false,moving);
      gainTable(panels,results,moving);
      explain(host,entry,"Compare the best fits","\\Delta_k=\\mathrm{WSS}(k-1)-\\mathrm{WSS}(k)");
      break;
    case "silhouette":
      oneSilhouette(panels,moving);
      explain(host,entry,"Compare distances to samples","s(i)=\\frac{b(i)-a(i)}{\\max\\{a(i),b(i)\\}}");
      break;
    default: {
      const last=entry.stepKey==="choice";
      countChart(panels,results,false,false);
      countChart(panels,results,true,moving && !last);
      explain(host,entry,last?"Weigh separation against added complexity":"One score per sample",last ?
        "\\bar s_5="+score(5)+"\\qquad\\bar s_6="+score(6) :
        "\\bar s_k=\\frac{1}{100}\\sum_{i=1}^{100}s(i)");
    }
  }
}
