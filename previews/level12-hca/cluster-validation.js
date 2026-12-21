import { chart, explain, svg, rect, text, line, element, motion, appear, trace,
  fmt, blend, ink, muted, teal, brick, surface } from "./hca-analysis.js";
import { zSamples } from "./water100.js";
import { euclidean } from "./hca.js";
import { compareCounts, starts, waterOrder, adjustedRand } from "./kmeans-model.js";
import { assessSearch, peak, singleStartWinners, pairedMembership } from "./cluster-selection.js";
import { nullMaxima } from "./cluster-reference.js";

const indices = n => Array.from({length:n}, (_, i) => i);
const n = zSamples.length;
let models;
function estimates() {
  // Start fresh. Neither the demonstration fit nor the simulation labels enter.
  return models ??= compareCounts(zSamples.map(({values}) => ({values})), indices(10).map(i => i+1));
}
const plot = (panels, title, detail, alt) => chart(panels, title, detail, 550, 375, alt);
function row(scene, fields, xs, y, colour = ink, size = 20) {
  fields.forEach((value,i) => text(scene, xs[i], y, value, colour, size));
}
function note(scene, value, colour = muted) {
  text(scene, 275, 348, value, colour, 18, "middle", 700);
}
function grow(bar, x, moving, delay) {
  if (!moving) return;
  bar.style.transformOrigin=x+"px 0";
  motion(bar,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],600,delay);
}

function baseline(panels, model, moving) {
  const scene=plot(panels,"Water samples","100 × 10","Ten z-scores per row. All 100 rows share the same centre.");
  const sums=indices(10).map(()=>0);
  const mean=model.fit.final.next[0];
  const x=j=>56+j*44;
  indices(10).forEach(j => text(scene,x(j)+21,22,j+1,muted,17));
  waterOrder.forEach((i,r) => {
    const strip=svg(scene,"g",{});
    zSamples[i].values.forEach((z,j)=>{
      rect(strip,x(j),40+r*2.35,43,2.4,blend(z<0?teal:brick,Math.min(98,Math.abs(z)*53)));
      sums[j]+=(z-mean[j])**2;
    });
    if(moving) appear(strip,6*r);
  });
  line(scene,56,284,495,284,muted);
  mean.forEach((value,j)=>text(scene,x(j)+21,303,fmt(Math.abs(value),0),ink,19));
  note(scene,"One centre at the ten column means");
  const totals=plot(panels,"Sum of squared deviations","k = 1","Each autoscaled column contributes 99 to the total.");
  text(totals,43,27,"Variable",muted,16,"start");
  text(totals,494,27,"Sum",muted,16);
  sums.forEach((v,j)=>{
    const y=57+25*j;
    text(totals,63,y,j+1,ink,17);
    const bar=rect(totals,126,y-7,3.2*v,14,teal,2);
    grow(bar,126,moving,600+j*80);
    const label=text(totals,494,y,fmt(v,0),teal,18);
    if(moving) appear(label,900+j*80);
  });
  const result=text(totals,275,337,"Total WSS = "+fmt(model.fit.final.wss,0),brick,24,"middle",750);
  if(moving) appear(result,1950);
}

// Cross the two assignments. A ribbon follows the same samples through both fits.
function memberships(panels, model, moving) {
  const [a,,b]=model.runs;
  const {parts,changed}=pairedMembership(a.assignment,b.assignment);
  const score=adjustedRand(a.assignment,b.assignment);
  const k=model.k;
  const scene=plot(panels,"Same samples, two starts","k = "+k,
    "Band widths count samples shared by the two fits. "+changed+" pairs change their relationship.");
  const unit=1.96, gap=15;
  const palette=[teal,brick,"#b17b21"];
  function positions(counts) {
    let y=68;
    return counts.map(count=>{const box={top:y,h:count*unit}; y+=box.h+gap;return box;});
  }
  const left=positions(parts.map(r=>r.reduce((s,v)=>s+v,0)));
  const right=positions(indices(k).map(j=>parts.reduce((s,r)=>s+r[j],0)));
  const used=right.map(r=>r.top);
  parts.forEach((r,i)=>{
    let y=left[i].top;
    r.forEach((count,j)=>{
      if(!count) return;
      const h=count*unit;
      const y1=y+h/2,y2=used[j]+h/2;
      const ribbon=svg(scene,"path",{d:"M122 "+y1+" C247 "+y1+" 303 "+y2+" 428 "+y2,
        stroke:blend(palette[i],52),fill:"none","stroke-width":h-1,"data-members":count});
      if(moving) trace(ribbon,420+210*i,920);
      y+=h; used[j]+=h;
    });
  });
  [a,b].forEach((run,t)=>{
    const x=t?428:101;
    text(scene,t?433:116,19,"Start "+(t?3:1),ink,20);
    text(scene,t?433:116,43,"Rows "+run.seeds.map(j=>zSamples[j].label).join(", "),muted,17);
    (t?right:left).forEach(({top,h},i)=>{
      const group=svg(scene,"g",{});
      rect(group,x,top,21,h,palette[i],3);
      text(group,t?460:90,top+h/2,"#"+(i+1)+"  ("+Math.round(h/unit)+")",ink,17,t?"start":"end");
      if(moving) appear(group,t?1260:0);
    });
    text(scene,t?433:116,319,"WSS "+fmt(run.wss,1),ink,18);
  });
  note(scene,"Numbers in brackets count samples.");
  const pairs=n*(n-1)/2;
  const results=plot(panels,"Which pairs stay together?","All sample pairs",
    "Count whether each pair was together or apart in each run, regardless of labels.");
  const counts=[[0,0],[0,0]];
  a.assignment.forEach((u,i)=>{
    for(let j=0;j<i;j++) counts[+(u!==a.assignment[j])][+(b.assignment[i]!==b.assignment[j])]++;
  });
  text(results,338,24,"Start 3",ink,19);
  row(results,["Start 1","Together","Apart"],[83,242,431],60,muted,18);
  counts.forEach((r,i)=>{
    text(results,83,114+i*76,i?"Apart":"Together",ink,19);
    r.forEach((count,j)=>{
      const g=svg(results,"g",{"data-pairs":count});
      const c=i===j?teal:brick;
      rect(g,151+j*189,79+i*76,182,70,blend(c,count?21:5),4);
      text(g,242+j*189,114+i*76,count,c,24,"middle",750);
      if(moving) appear(g,1550+(i*2+j)*160);
    });
  });
  text(results,275,261,changed+" of "+pairs+" pairs change status",changed?brick:teal,20);
  text(results,275,305,"Adjusted Rand index = "+fmt(score,3),ink,23,"middle",750);
  note(results,"1 = identical groups     ·     0 = chance agreement");
  return {score};
}

function searchTable(panels, models, k, moving) {
  const scene=plot(panels,"Completed fits",starts+" starts per k","Each row shows the smallest and largest WSS, and how often the best grouping recurs.");
  const xs=[40,153,292,450];
  row(scene,["k","Min WSS","Max WSS","Best fit repeats"],xs,24,muted,18);
  line(scene,14,45,536,45);
  models.forEach(({k:i,fit,runs,hits})=>{
    const y=64+(i-1)*28;
    if(i===k||i%2===0) rect(scene,12,y-13,526,26,blend(i===k?teal:muted,i===k?15:5),2);
    text(scene,xs[0],y,i,i>k&&k?muted:ink,18);
    if(k&&i>k)return;
    const g=svg(scene,"g",{"data-fitted":i});
    row(g,[fmt(fit.final.wss,1),fmt(Math.max(...runs.map(r=>r.wss)),1),hits+" / "+starts],xs.slice(1),y,i===k?teal:ink,18);
    if(moving && i===k) appear(g,2020);
  });
  note(scene,"Last column counts identical memberships.");
}

function restartPlot(panels, model, moving) {
  const {k,runs,fit}=model;
  const min=fit.final.wss;
  const scene=plot(panels,"Final WSS by start","k = "+k,"Each dot is one converged fit. The line tracks the lowest WSS so far.");
  const lo=Math.max(0, Math.floor(min/50)*50-15);
  const hi=50*Math.ceil(Math.max(...runs.map(r=>r.wss))/50);
  const x=i=>65+453*i/(starts-1),y=v=>274-(v-lo)*216/(hi-lo);
  for(let t=0;t<=4;t++){
    const v=lo+(hi-lo)*t/4;
    line(scene,59,y(v),531,y(v));text(scene,49,y(v),fmt(v,0),muted,16,"end");
  }
  [1,10,20,30,40,50].forEach(i=>text(scene,x(i-1),298,i,muted,17));
  svg(scene,"circle",{cx:77,cy:23,r:5,fill:teal});
  text(scene,91,23,"One fit",ink,17,"start");
  line(scene,262,23,300,23,brick,3);
  text(scene,314,23,"Best so far",ink,17,"start");
  let best=Infinity;
  runs.forEach(({wss},i)=>{
    const next=Math.min(best,wss);
    const g=svg(scene,"g",{"data-restart":i+1});
    if(i){
      line(g,x(i-1),y(best),x(i),y(best),brick,2);
      if(next<best)line(g,x(i),y(best),x(i),y(next),brick,2);
    }
    const point=svg(g,"circle",{cx:x(i),cy:y(wss),r:4.1,fill:Math.abs(wss-min)<1e-8?brick:teal});
    svg(point,"title",{},"Start "+(i+1)+"   WSS "+fmt(wss,2));
    if(moving) appear(g,i*36,165);
    best=next;
  });
  note(scene,"Start "+(runs.findIndex(r=>Math.abs(r.wss-min)<1e-8)+1)+" first reaches WSS "+fmt(min,2),brick);
}

function stability(panels, models, moving) {
  const scene=plot(panels,"Mean adjusted Rand index","Across starts","Average over every pair of starts. One means perfect agreement.");
  text(scene,33,26,"k",muted,17);
  for(let i=0;i<=4;i++) {
    const x=74+i*93;
    text(scene,x,26,fmt(i/4,2),muted,16);
    line(scene,x,43,x,317);
  }
  models.slice(1).forEach(({k,ari},i)=>{
    const y=62+i*30;
    text(scene,33,y,k,ink,18);
    const bar=rect(scene,74,y-10,ari*372,20,teal,3);
    bar.dataset.ari=k;
    grow(bar,74,moving,120*i);
    text(scene,492,y,fmt(ari,3),ink,18);
  });
  note(scene,"The 100 water samples stay fixed.");
}

function startsScene(host,panels,entry,models,moving) {
  const stage=entry.stepKey;
  if(stage==="baseline"){
    baseline(panels,models[0],moving);
    explain(host,entry,"No group labels","W_1=10\\times(100-1)=990");
  } else if(stage==="swap"||stage==="change"){
    const {score}=memberships(panels,models[stage==="swap"?1:2],moving);
    explain(host,entry,"Compare pairs of samples","\\binom{100}{2}=4950\\qquad\\mathrm{ARI}="+fmt(score,3));
  } else if(stage==="stability"){
    stability(panels,models,moving);
    searchTable(panels,models,0,false);
    explain(host,entry,"Sensitivity to starting centres","\\binom{50}{2}=1225\\ \\text{pairs of starts}");
  } else {
    const k=Number(stage.slice(3));
    restartPlot(panels,models[k-1],moving);
    searchTable(panels,models,k,moving);
    explain(host,entry,"Fit each k from scratch","W_{"+k+"}=\\min_{r=1,\\ldots,50} W_{"+k+",r}="+fmt(models[k-1].fit.final.wss));
  }
}

function gainTable(panels,results,moving) {
  const scene=plot(panels,"Gain from one more centre","Drop in WSS","Compare successive changes in within-cluster variation.");
  const xs=[94,264,438];
  row(scene,["Change","WSS drop","Relative drop"],xs,36,muted,19);
  results.slice(1).forEach(({k,fit},i)=>{
    const before=results[i].fit.final.wss;
    const gain=before-fit.final.wss;
    const g=svg(scene,"g",{});
    const y=73+30*i;
    if(i%2===0) rect(g,16,y-14,518,28,blend(muted,6),3);
    row(g,[(k-1)+" → "+k,fmt(gain,1),fmt(gain/before*100,1)+"%"],xs,y);
    if (moving) appear(g,250+220*i);
  });
  note(scene,"Relative to the previous WSS");
}

function oneSilhouette(panels,model,moving) {
  const {assignment,counts} = model.fit.final;
  const i=zSamples.findIndex(s=>s.label==="005"), own=assignment[i];
  const distances=counts.map(()=>[]);
  zSamples.forEach((other,j)=>{
    if (j!==i) distances[assignment[j]].push(euclidean(zSamples[i].values,other.values));
  });
  const means=distances.map(ds=>ds.reduce((s,d)=>s+d,0)/ds.length);
  const a=means[own], b=Math.min(...means.filter((_,g)=>g!==own)), other=means.findIndex((v,g)=>v===b&&g!==own);
  const scene=plot(panels,"Distances from 005","99 other samples","Each dot is a sample distance. The vertical tick marks the mean.");
  const x=d=>66+59*d;
  for(let d=0;d<=7;d++) {
    line(scene,x(d),27,x(d),286);
    text(scene,x(d),307,d,muted,16);
  }
  distances.forEach((ds,g)=>{
    const band=svg(scene,"g",{});
    const y=34+(g+.5)*244/counts.length;
    const c=g===own ? teal : g===other ? brick : muted;
    text(band,31,y,"#"+(g+1),c,19);
    ds.forEach((d,j)=>svg(band,"circle",{cx:x(d),cy:y+((j%5)-2)*4,r:3.3,fill:c,opacity:.71}));
    line(band,x(means[g]),y-18,x(means[g]),y+18,ink,3.5);
    text(band,510,y,fmt(means[g]),c,18);
    if (moving) appear(band,g===own?0:400+230*g);
  });
  note(scene,"Ticks show mean distances to group members.");
  const details=plot(panels,"Silhouette of 005","k = "+model.k,"Compare the average distance inside the fitted group with that to its nearest neighbour.");
  const s=(b-a)/Math.max(a,b);
  [[a,"a","Own group #"+(own+1),teal],[b,"b","Nearest other group #"+(other+1),brick]].forEach(([v,symbol,label,c],j)=>{
    const y=45+110*j;
    text(details,32,y,label,c,21,"start");
    text(details,513,y,symbol+" = "+fmt(v),c,21,"end");
    const bar=rect(details,32,y+26,84*v,22,c,4);
    bar.style.transformOrigin="32px 0";
    if(moving) motion(bar,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],650,460+700*j);
  });
  const answer=text(details,275,277,"s(005) = "+fmt(s,3),teal,26);
  if(moving) appear(answer,1850);
  note(details,s>0?"005 is closer on average to its own group.":"Check the assignment of sample 005.");
}

// The axes stay fixed as the scan reveals additional candidates.
function curve(panels, models, metric, limit, moving) {
  const within=metric==="wss", ch=metric==="ch";
  const points=within?models:models.slice(1);
  const title=within?"Within-cluster sum of squares":ch?"Caliński–Harabasz index":"Mean silhouette";
  const detail=within?"Smallest of "+starts:ch?"Pseudo-F":"100 samples";
  const values=points.map(m=>within?m.fit.final.wss:m[metric]);
  const top=within?null:peak(points.filter(m=>m.k<=limit),metric);
  const scene=plot(panels,title,detail,points.filter(m=>m.k<=limit).map((m,i)=>m.k+" groups, "+fmt(values[i],3)).join(". "));
  const x=i=>84+411*i/(points.length-1);
  const ticks=within?[0,200,400,600,800,1000]:ch?[60,70,80,90,100]:[.34,.38,.42,.46,.50,.54];
  const y=v=>290-(v-ticks[0])*237/(ticks.at(-1)-ticks[0]);
  for(const t of ticks) {
    line(scene,56,y(t),530,y(t));
    text(scene,50,y(t),t<1?fmt(t):t,muted,16,"end");
  }
  const pace=limit===10?275:450;
  points.forEach(({k},i)=>{
    text(scene,x(i),310,k,k===top?.k?brick:ink,18);
    if(k>limit||i===0)return;
    const link=line(scene,x(i-1),y(values[i-1]),x(i),y(values[i]),teal,3.8);
    if(moving) trace(link,pace*(i-1),pace);
  });
  points.forEach(({k},i)=>{
    if(k>limit)return;
    const c=k===top?.k?brick:teal;
    const g=svg(scene,"g",{"data-fit-k":k,"data-metric":metric});
    svg(g,"circle",{cx:x(i),cy:y(values[i]),r:6,fill:c,stroke:surface,"stroke-width":1.5});
    const low=(!within&&values[i]<values[i-1]&&values[i]<=values[i+1])||(!within&&[4,7,10].includes(k));
    const label=text(g,x(i)+(within&&k===2?14:0),y(values[i])+(low?24:-23),
      fmt(values[i],within?1:ch?2:3),c,16,"middle",750);
    label.setAttribute("class","height-text");
    if(moving) appear(g,pace*i,200);
  });
  note(scene,within?"Number of centres k":"Number of centres k   ·   undefined at k = 1");
}

function breakdown(panels, models, k, moving) {
  const total=models[0].fit.final.wss, within=models[k-1].fit.final.wss, between=total-within;
  const scene=plot(panels,"Partition the total","k = "+k,"The between-group and within-group sums add to the original total.");
  const length=v=>470*v/total;
  text(scene,40,44,"One centre",ink,20,"start");
  text(scene,510,44,"W₁ = "+fmt(total,1),ink,20,"end");
  rect(scene,40,69,470,40,blend(muted,41),3);
  const boundary=40+length(between);
  line(scene,boundary,69,boundary,197,muted,2).setAttribute("stroke-dasharray","5 5");
  [[40,between,teal,"Between"],[boundary,within,brick,"Within"]].forEach(([x,v,c,title],i)=>{
    grow(rect(scene,x,197,length(v),40,c,2),x,moving,360*i);
    const group=svg(scene,"g",{});
    text(group,x+length(v)/2,266,title,c,21);
    text(group,x+length(v)/2,298,fmt(v,2),ink,22);
    if(moving) appear(group,400+360*i);
  });
  note(scene,"Each fit uses all ten measurements.");
}

function ratio(panels, models, k, moving) {
  const score=models[k-1], within=score.fit.final.wss, between=models[0].fit.final.wss-within;
  const scene=plot(panels,"Adjust for model size","k = "+k,"Divide between and within sums by their respective degrees of freedom.");
  const xs=[87,220,329,452];
  row(scene,["Source","SS","df","SS / df"],xs,46,muted,19);
  [[between,k-1,teal,"Between"],[within,n-k,brick,"Within"]].forEach(([v,df,c,label],i)=>{
    const g=svg(scene,"g",{});
    const y=108+68*i;
    rect(g,16,y-29,518,58,blend(c,12),3);
    row(g,[label,fmt(v),df,fmt(v/df)],xs,y,c,21);
    if(moving) appear(g,650+450*i);
  });
  const result=text(scene,275,268,"CH("+k+") ≈ "+fmt(between/(k-1))+" / "+fmt(within/(n-k),4)+" ≈ "+fmt(score.ch),ink,23,"middle",720);
  if(moving) appear(result,1700);
  note(scene,"df = degrees of freedom");
}

function singleStarts(panels,models,moving) {
  const winners=singleStartWinners(models,n);
  const scene=plot(panels,"One start per k","50 searches","Each tile shows the winning k for one matched series of starting rows.");
  const choices=[...new Set(winners)].sort((a,b)=>a-b);
  const palette=[teal,"#a66112",brick,"#5853a1"];
  winners.forEach((v,i)=>{
    const g=svg(scene,"g",{"data-single-winner":v});
    const x=58+(i%10)*48, y=54+Math.floor(i/10)*47;
    const c=palette[choices.indexOf(v)%palette.length];
    rect(g,x-20,y-20,41,40,blend(c,18),4);
    text(g,x,y,v,c,21,"middle",740);
    if(moving) appear(g,32*i,180);
  });
  choices.forEach((k,i)=>text(scene,275+(i-(choices.length-1)/2)*125,304,
    "k = "+k+" ("+winners.filter(v=>v===k).length+")",palette[i%4],18));
  note(scene,"Counts in brackets show how often each k wins.");
}

function scoreTable(panels,models,limit,moving) {
  const current=models.slice(1,limit);
  const winner=peak(current,"ch");
  const scene=plot(panels,"Ranking the fits","Highest CH wins","Use WSS from the best fit at each k.");
  const xs=[44,158,301,454];
  row(scene,["k","Within","Between","CH"],xs,27,muted,18);
  line(scene,15,50,535,50);
  models.slice(1).forEach(({k,fit,ch},i)=>{
    const y=72+30*i;
    text(scene,44,y,k,k>limit?muted:ink,18);
    if(k>limit)return;
    const g=svg(scene,"g",{"data-score-k":k});
    if(k===winner.k) rect(g,80,y-14,452,28,blend(brick,15),3);
    row(g,[fmt(fit.final.wss),fmt(models[0].fit.final.wss-fit.final.wss),fmt(ch)],xs.slice(1),y,k===winner.k?brick:ink,18);
    if(moving) appear(g,i*(limit===10?275:450),200);
  });
  const caption=text(scene,275,348,"Largest so far at k = "+winner.k,brick,18);
  if(moving) appear(caption,limit===10?2510:1050);
}

function selectionRule(panels, moving) {
  const scale=plot(panels,"Which fit scores highest?","k = 2 to 10",
    "Each extra centre adds one between-group degree of freedom and removes one within-group degree of freedom.");
  const xs=[55,205,408];
  row(scale,["k","Between df","Within df"],xs,30,muted,19);
  line(scale,14,51,536,51);
  indices(9).forEach(i=>{
    const g=svg(scale,"g",{});
    const k=i+2, y=75+29*i;
    rect(g,123,y-11,(k-1)*18,22,blend(teal,25),2);
    rect(g,326,y-11,(n-k)*1.67,22,blend(brick,21),2);
    row(g,[k,k-1,n-k],xs,y,ink,18);
    if(moving)appear(g,100*i);
  });
  note(scale,"For equal CH scores, take the smaller k.");
  const rule=plot(panels,"Should we keep one group?","Global test",
    "Use the maximum score across the entire search to test a single Gaussian cloud against the water measurements.");
  const block=(x,y,w,c,lines,delay)=>{
    const g=svg(rule,"g",{});
    rect(g,x,y,w,79,blend(c,14),7);
    lines.forEach((s,i)=>text(g,x+w/2,y+25+i*30,s,i?ink:c,19,"middle",i?540:730));
    if(moving)appear(g,delay);
  };
  block(42,19,466,teal,["One Gaussian population","Ten independent normal measurements"],140);
  line(rule,275,98,275,127,muted,2);
  block(42,127,466,teal,["Is the peak CH unusually high?","Compare with simulated peaks"],630);
  [144,406].forEach(x=>{
    line(rule,275,206,x,249,muted,2);
  });
  block(21,249,246,brick,["No    ·    p > 0.05","Keep k = 1"],1250);
  block(283,249,246,teal,["Yes    ·    p ≤ 0.05","Take k at peak CH"],1250);
}

function scoresScene(host,panels,entry,models,moving) {
  const step=entry.stepKey;
  const best=peak(models,"ch");
  if(step==="wss") {
    curve(panels,models,"wss",10,moving);
    gainTable(panels,models,moving);
    explain(host,entry,"Why WSS alone is insufficient","\\Delta_k=W_{k-1}-W_k");
  } else if(step==="ratio") {
    breakdown(panels,models,2,moving);
    ratio(panels,models,2,moving);
    explain(host,entry,"The ANOVA idea","\\mathrm{CH}(k)=\\frac{(W_1-W_k)/(k-1)}{W_k/(n-k)}");
  } else if(step==="rule") {
    selectionRule(panels,moving);
    explain(host,entry,"Fix the rule before ranking the fits","T=\\max_{2\\leq k\\leq 10}\\mathrm{CH}(k)");
  } else if(step==="oneStart") {
    singleStarts(panels,models,moving);
    curve(panels,models,"ch",10,false);
    explain(host,entry,"One start can change the decision","\\underset{2\\le k\\le 10}{\\arg\\max}\\;\\mathrm{CH}(k)="+best.k);
  } else {
    const limit=step==="early"?3:10;
    curve(panels,models,"ch",limit,moving);
    scoreTable(panels,models,limit,moving);
    explain(host,entry,limit===3?"A local decline":"Score every candidate",limit===3?
      "\\mathrm{CH}(2)="+fmt(models[1].ch)+">"+fmt(models[2].ch)+"=\\mathrm{CH}(3)":
      "\\max_{2\\le k\\le 10}\\mathrm{CH}(k)="+fmt(best.ch));
  }
}

function nullExperiment(panels, moving) {
  const scene=plot(panels,"One reference data set","No groups supplied","Simulate 100 samples with ten independent normal measurements. Repeat all preprocessing and fits.");
  const steps=[
    ["Simulate one population","100 rows × 10 independent normal variables"],
    ["Autoscale each column","Subtract its mean and divide by its sample SD"],
    ["Run the entire search","k = 1 to 10, with 50 starts at each k"],
    ["Keep one maximum","First simulation     max CH = "+fmt(nullMaxima[0])]
  ];
  steps.forEach(([heading,sub],i)=>{
    const g=svg(scene,"g",{});
    const y=43+i*78;
    if(i<3)line(g,46,y+15,46,y+72,muted,2);
    svg(g,"circle",{cx:46,cy:y,r:18,fill:blend(teal,18)});
    text(g,46,y,i+1,teal,19);
    text(g,85,y,heading,ink,21,"start",740);
    text(g,85,y+30,sub,muted,17,"start");
    if(moving)appear(g,500*i);
  });
  note(scene,"Repeat with "+nullMaxima.length+" independent data sets.");
}

function nullPlot(panels,decision,reveal,moving) {
  const observed=decision.best.ch;
  const scene=plot(panels,"Reference maxima","One dot per search",
    "Each dot represents the largest CH from a separate simulated data set. Observed maximum "+fmt(observed)+".");
  const x=v=>reveal?56+v*4.52:56+(v-9)*75.33;
  const ticks=reveal?[0,20,40,60,80,100]:[9,10,11,12,13,14,15];
  const offset=1800;
  ticks.forEach(t=>{
    line(scene,x(t),91,x(t),273);
    text(scene,x(t),296,t,muted,17);
  });
  line(scene,56,273,x(ticks.at(-1)),273,muted,1.4);
  // Stack dots in narrow score bins. Preserve the full range up to the water maximum.
  const bins=new Map();
  nullMaxima.forEach((v,i)=>{
    const column=reveal?Math.round(v):Math.round(v*10)/10;
    const level=bins.get(column)||0;
    bins.set(column,level+1);
    const point=svg(scene,"circle",{"data-reference":i+1,cx:x(column),
      cy:269-level*(reveal?2.08:7.8),r:reveal?1.4:3.65,fill:teal});
    svg(point,"title",{},"Maximum CH "+fmt(v,3));
    if(moving&&!reveal) appear(point,offset+7*i,130);
  });
  text(scene,42,29,"Simulated range",teal,18,"start");
  text(scene,42,57,fmt(Math.min(...nullMaxima))+" – "+fmt(Math.max(...nullMaxima)),teal,21,"start",730);
  if(reveal){
    const g=svg(scene,"g",{"data-observed":fmt(observed)});
    text(g,505,29,"Water samples",brick,18,"end");
    text(g,505,57,"max CH = "+fmt(observed),brick,21,"end",730);
    const bar=line(g,x(observed),273,x(observed),89,brick,3);
    svg(g,"circle",{cx:x(observed),cy:89,r:6,fill:brick});
    if(moving){appear(g,160);trace(bar,190,650);}
  }
  note(scene,"Maximum CH across k = 2 to 10");
}

function nullResult(panels,decision,moving) {
  const scene=plot(panels,"Global Monte Carlo test","One comparison","Count reference maxima at least as large as the observed maximum.");
  const {p,alpha,above}=decision;
  const lines=[
    ["Simulated searches",nullMaxima.length],
    ["At least as high as the water result",above],
    ["Monte Carlo p",fmt(p,3)],
    ["Decision threshold",fmt(alpha)]
  ];
  lines.forEach(([label,value],i)=>{
    const g=svg(scene,"g",{});
    const y=48+i*62;
    if(i===2)rect(g,16,y-26,518,52,blend(teal,14),4);
    text(g,29,y,label,ink,19,"start");
    text(g,514,y,value,teal,21,"end",750);
    if(moving)appear(g,750+i*300);
  });
  const result=text(scene,275,302,p<=alpha?"Reject this reference model":"Retain one group",brick,23,"middle",750);
  if(moving)appear(result,2050);
  note(scene,"Correlated variables can also raise the score.");
}

function decisionTable(panels,models,decision,moving) {
  const scene=plot(panels,"All candidates","Same 100 samples","The decision uses the maximum CH if the reference model is rejected.");
  const xs=[35,143,272,383,486];
  row(scene,["k","WSS","Mean ARI","CH","Silhouette"],xs,25,muted,17);
  line(scene,12,45,538,45);
  models.forEach(({k,fit,ari,ch,silhouette},i)=>{
    const g=svg(scene,"g",{"data-candidate":k});
    const y=62+28*i;
    const winner=k===decision.selected;
    if(winner||i%2===1)rect(g,12,y-13,526,26,blend(winner?brick:muted,winner?17:5),2);
    row(g,[k,fmt(fit.final.wss,1),ari===null?"—":fmt(ari,3),ch===null?"—":fmt(ch),
      silhouette===null?"—":fmt(silhouette,3)],xs,y,winner?brick:ink,18);
    if(moving)appear(g,115*i);
  });
  note(scene,"ARI measures agreement across starts.");
  const choice=plot(panels,"Decision for these data","Fixed search rule","For k = 1 retain one centre, otherwise select the maximum pseudo-F.");
  choice.dataset.selectedK=decision.selected;
  const leaders=models.filter(m=>m.ch!==null).sort((a,b)=>b.ch-a.ch);
  const a=leaders[0], b=leaders[1];
  text(choice,35,43,"Global test",muted,19,"start");
  text(choice,515,43,"p = "+fmt(decision.p,3),teal,21,"end");
  [a,b].forEach(({k,ch},i)=>{
    const y=102+i*62;
    text(choice,36,y,"k = "+k,ink,20,"start");
    grow(rect(choice,113,y-10,3.05*ch,20,i?teal:brick,2),113,moving,750+i*350);
    text(choice,512,y,fmt(ch),ink,20,"end");
  });
  text(choice,275,217,"Difference in CH = "+fmt(a.ch-b.ch),muted,19);
  const result=text(choice,275,282,"Working model     k = "+decision.selected,brick,29,"middle",750);
  if(moving)appear(result,1840);
  note(choice,"Recheck with new samples.");
}

export function drawValidation(host,entry,moving) {
  const panels=element(host,"div","walk-panels");
  const results=estimates();
  if(entry.route==="kmeans-test") return startsScene(host,panels,entry,results,moving);
  if(entry.route==="kmeans-splits") return scoresScene(host,panels,entry,results,moving);
  const decision=assessSearch(results,nullMaxima);
  switch(entry.stepKey) {
    case "reference":
      nullExperiment(panels,moving);
      nullPlot(panels,decision,false,moving);
      explain(host,entry,"Start with a single Gaussian population","T=\\max_{2\\le k\\le 10}\\mathrm{CH}(k)");
      break;
    case "global":
      nullPlot(panels,decision,true,moving);
      nullResult(panels,decision,moving);
      explain(host,entry,"Test the whole search once",
        "p=\\frac{1+"+decision.above+"}{1+"+nullMaxima.length+"}="+fmt(decision.p,3));
      break;
    case "silhouette":
      oneSilhouette(panels,decision.best,moving);
      explain(host,entry,"Check separation for a single sample","s(i)=\\frac{b(i)-a(i)}{\\max\\{a(i),b(i)\\}}");
      break;
    case "compare":
      curve(panels,results,"ch",10,false);
      curve(panels,results,"silhouette",10,moving);
      explain(host,entry,"A second view of separation","\\bar s_k=\\frac{1}{100}\\sum_{i=1}^{100}s(i)");
      break;
    case "choice":
      decisionTable(panels,results,decision,moving);
      explain(host,entry,"Choose with the rule set at the start",
        "\\hat k=\\begin{cases}1 & p>0.05\\\\ \\arg\\max_k\\mathrm{CH}(k) & p\\leq 0.05\\end{cases}");
      break;
  }
}
