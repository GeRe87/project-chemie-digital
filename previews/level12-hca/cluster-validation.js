import { comparisonTree, chart, explain, svg, rect, text, line, element, motion, appear, trace,
  fmt, blend, ink, muted, teal, brick, surface } from "./hca-analysis.js";
import { zSamples } from "./water100.js";
import { drawExample } from "./cluster-example.js";
import { compareCounts, starts } from "./kmeans-model.js";
import { singleStartWinners, summariseWins } from "./cluster-selection.js";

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
    if(moving && k===10) appear(g,275*(i-1));
    else if(moving && i===k) appear(g,2020);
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

function curve(panels, models, metric, limit, moving) {
  const within=metric==="wss";
  const points=within?models:models.slice(1);
  const title=within?"Within-cluster sum of squares":"Caliński–Harabasz index";
  const detail=within?"Smallest of "+starts:"Pseudo-F";
  const values=points.map(m=>within?m.fit.final.wss:m[metric]);
  const highlight=k=>!within && (k===2 || k===5);
  const scene=plot(panels,title,detail,points.filter(m=>m.k<=limit).map((m,i)=>m.k+" groups, "+fmt(values[i],3)).join(". "));
  const x=i=>84+411*i/(points.length-1);
  const ticks=within?[0,200,400,600,800,1000]:[60,70,80,90,100];
  const y=v=>290-(v-ticks[0])*237/(ticks.at(-1)-ticks[0]);
  for(const t of ticks) {
    line(scene,56,y(t),530,y(t));
    text(scene,50,y(t),t<1?fmt(t):t,muted,16,"end");
  }
  const pace=limit===10?275:450;
  points.forEach(({k},i)=>{
    text(scene,x(i),310,k,highlight(k)?brick:ink,18);
    if(k>limit||i===0)return;
    const link=line(scene,x(i-1),y(values[i-1]),x(i),y(values[i]),teal,3.8);
    if(moving) trace(link,pace*(i-1),pace);
  });
  points.forEach(({k},i)=>{
    if(k>limit)return;
    const c=highlight(k)?brick:teal;
    const g=svg(scene,"g",{"data-fit-k":k,"data-metric":metric});
    svg(g,"circle",{cx:x(i),cy:y(values[i]),r:6,fill:c,stroke:surface,"stroke-width":1.5});
    const low=(!within&&values[i]<values[i-1]&&values[i]<=values[i+1])||(!within&&[4,7,10].includes(k));
    const label=text(g,x(i)+(within&&k===2?14:0),y(values[i])+(low?24:-23),
      fmt(values[i],within?1:2),c,16,"middle",750);
    label.setAttribute("class","height-text");
    if(moving) appear(g,pace*i,200);
  });
  note(scene,within?"Number of centres k":"Number of centres k   ·   undefined at k = 1");
}

function singleStarts(host,panels,entry,models,moving) {
  const winners=singleStartWinners(models,n);
  const summary=summariseWins(winners);
  const palette=[teal,"light-dark(#935610, #ffc071)",brick,"light-dark(#5853a1, #b9b3ff)"];
  const colour=k=>palette[summary.findIndex(s=>s.k===k)%palette.length];
  const scene=plot(panels,"One start per k",winners.length+" searches",
    "Each tile shows the k with the highest CH in one search. "+summary.map(s=>"k = "+s.k+" wins "+s.count+" times").join(". "));
  winners.forEach(({k,ch},i)=>{
    const g=svg(scene,"g",{"data-single-winner":k});
    const x=58+(i%10)*48, y=54+Math.floor(i/10)*47;
    const c=colour(k);
    svg(g,"title",{},"Search "+(i+1)+" · k = "+k+" · CH = "+fmt(ch));
    rect(g,x-20,y-20,41,40,blend(c,18),4);
    text(g,x,y,k,c,21,"middle",740);
    if(moving) appear(g,32*i,180);
  });
  const totals=svg(scene,"g",{});
  summary.forEach(({k,count},i)=>text(totals,275+(i-(summary.length-1)/2)*125,304,
    "k = "+k+" ("+count+")",colour(k),18));
  if(moving) appear(totals,1560);
  note(scene,"Each tile shows the k with the highest CH.");

  const chart=plot(panels,"Win frequency","Winning scores only",summary.map(({k,share,median})=>
    "k = "+k+" won "+fmt(100*share,0)+"% of searches. Median winning CH "+fmt(median)).join(". "));
  const x=share=>71+share*335;
  const delay=32*winners.length;
  row(chart,["k","Share of searches won","Median CH"],[36,230,475],27,muted,18);
  line(chart,12,49,538,49);
  for(const tick of [0,.25,.5,.75,1]){
    line(chart,x(tick),58,x(tick),285);
    text(chart,x(tick),304,fmt(tick*100,0)+"%",muted,16);
  }
  summary.forEach(({k,count,share,median},i)=>{
    const g=svg(chart,"g",{"data-win-k":k,"data-wins":count,"data-median":fmt(median)});
    const c=colour(k), y=58+(i+.5)*227/summary.length;
    text(g,36,y,k,c,22,"middle",750);
    const bar=rect(g,x(0),y-14,x(share)-x(0),28,c,3);
    const label=text(g,x(share)+9,y,fmt(100*share,0)+"%",ink,19,"start",700);
    const score=text(g,475,y,fmt(median),ink,22,"middle",750);
    if(moving) {
      const start=delay+200*i;
      appear(g,start,180);
      grow(bar,x(0),true,start);
      appear(label,start+450,200);
      appear(score,start+650,240);
    }
  });
  note(chart,"Each median includes only the wins for that k.");
  const rates=summary.slice().sort((a,b)=>b.count-a.count).slice(0,2).map(({count,share})=>
    "\\frac{"+count+"}{"+winners.length+"}="+fmt(share*100,0)+"\\%");
  explain(host,entry,"Similar winning scores, different win rates",rates.join("\\qquad "));
}

function scoreTable(panels,models,limit,moving) {
  const scene=plot(panels,"Comparing the fits","Two similar peaks","Use WSS from the best fit at each k.");
  const xs=[44,158,301,454];
  row(scene,["k","Within","Between","CH"],xs,27,muted,18);
  line(scene,15,50,535,50);
  models.slice(1).forEach(({k,fit,ch},i)=>{
    const y=72+30*i;
    text(scene,44,y,k,k>limit?muted:ink,18);
    if(k>limit)return;
    const g=svg(scene,"g",{"data-score-k":k});
    const candidate=k===2 || k===5;
    if(candidate) rect(g,80,y-14,452,28,blend(brick,15),3);
    row(g,[fmt(fit.final.wss),fmt(models[0].fit.final.wss-fit.final.wss),fmt(ch)],xs.slice(1),y,candidate?brick:ink,18);
    if(moving) appear(g,i*(limit===10?275:450),200);
  });
  const caption=text(scene,275,348,"Similar scores for k = 2 and k = 5",brick,18);
  if(moving) appear(caption,limit===10?2510:1050);
}

// Display the two fitted partitions in dendrogram order. Each column holds
// five actual observations, so the 40/60 boundary stays fixed between steps.
function compareWithHCA(panels,models,detail,moving) {
  const levels=detail?[2,5]:[2];
  const order=comparisonTree(panels,levels,moving);
  const scene=plot(panels,"K-means","100 water samples",
    detail?"The two families of 40 and 60 samples divide into two and three groups of 20.":
      "The two families contain 40 and 60 samples. Each dot is one sample.");
  const rows=5, width=480, left=35;
  const step=width*rows/order.length;
  const edge=i=>left+width*i/order.length;
  const indices=order.map(s=>zSamples.indexOf(s));
  const boundaries=new Set();
  for (const k of levels) {
    const {fit,ch}=models.find(m=>m.k===k);
    const labels=indices.map(i=>fit.final.assignment[i]);
    const broad=k===2, colour=broad?teal:brick;
    const g=svg(scene,"g",{"data-candidate":k});
    const y=broad?29:309;
    text(g,left,y,broad?"Two families (k = 2)":"Five groups (k = 5)",colour,22,"start",750);
    text(g,left+width,y,"CH = "+fmt(ch),colour,22,"end",750);
    // Consecutive runs in leaf order show where K-means splits the samples.
    const breaks=labels.flatMap((id,i)=>id!==labels[i-1]?[i]:[]);
    breaks.forEach((start,j)=>{
      const end=breaks[j+1]??labels.length;
      const a=edge(start), b=edge(end);
      const block=svg(g,"g",{"data-size":end-start});
      const cy=broad?78:259;
      rect(block,a+3,cy-21,b-a-6,42,blend(colour,16),5);
      text(block,(a+b)/2,cy,(end-start)+(broad?" samples":""),colour,21,"middle",750);
      if(start && !boundaries.has(start)) {
        boundaries.add(start);
        const rule=line(block,a,105,a,232,colour,broad?4:1.8);
        if(moving && k===levels.at(-1))trace(rule,600+j*180,380);
      }
    });
    if(moving && k===levels.at(-1))appear(g,broad?180:890);
  }
  const assignment=models.find(m=>m.k===levels.at(-1)).fit.final.assignment;
  order.forEach((sample,i)=>{
    const x=left+(Math.floor(i/rows)+.5)*step;
    const y=122+(i%rows)*23;
    const dot=svg(scene,"circle",{cx:x,cy:y,r:7.8,fill:detail?brick:teal,
      "data-sample":sample.label,"data-group":assignment[indices[i]]});
    svg(dot,"title",{},"Sample "+sample.label);
    if(moving && detail)motion(dot,[{fill:teal},{fill:brick}],460,850+Math.floor(i/rows)*48);
    else if(moving)appear(dot,400+i*10,230);
  });
  const caption=text(scene,275,detail?352:296,detail?"Two subgroups on the left, three on the right.":"One dot per sample, in HCA leaf order.",muted,18);
  if(moving)appear(caption,detail?2060:1520);
}

export function drawValidation(host,entry,moving) {
  const panels=element(host,"div","walk-panels");
  if(entry.route!=="kmeans-count") return drawExample(host,panels,entry,moving);
  const results=estimates();
  switch(entry.stepKey) {
    case "fit3":
      restartPlot(panels,results[2],moving);
      searchTable(panels,results,3,moving);
      explain(host,entry,"Keep the smallest WSS at each k","W_k=\\min_{r=1,\\ldots,50} W_{k,r}");
      break;
    case "wss":
      curve(panels,results,"wss",10,moving);
      searchTable(panels,results,10,moving);
      explain(host,entry,"What did we save?","W_4-W_5\\approx97\\qquad W_5-W_6\\approx23");
      break;
    case "stability":
      stability(panels,results,moving);
      searchTable(panels,results,0,false);
      explain(host,entry,"Compare every pair of starts at the same k","\\binom{50}{2}=1\\,225\\ \\text{pairs of fits}");
      break;
    case "scan":
      curve(panels,results,"ch",10,moving);
      scoreTable(panels,results,10,moving);
      explain(host,entry,"Compare each fit with one centre","\\mathrm{CH}(k)=\\frac{(W_1-W_k)/(k-1)}{W_k/(100-k)}");
      break;
    case "oneStart":
      singleStarts(host,panels,entry,results,moving);
      break;
    case "families":
      compareWithHCA(panels,results,false,moving);
      explain(host,entry,"The same two families in both methods",
        "\\frac{"+results[1].hits+"}{"+starts+"}= "+fmt(100*results[1].hits/starts,0)+"\\%\\ \\text{of starts}");
      break;
    case "choice":
      compareWithHCA(panels,results,true,moving);
      explain(host,entry,"Two levels of detail",
        "\\mathrm{CH}(5)-\\mathrm{CH}(2)\\approx "+fmt(results[4].ch-results[1].ch));
      break;
  }
}
