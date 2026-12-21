import { chart, explain, svg, rect, text, line, element, motion, appear, trace,
  fmt, blend, ink, muted, teal, brick, surface } from "./hca-analysis.js";
import { zSamples } from "./water100.js";
import { drawExample } from "./cluster-example.js";
import { compareCounts, starts } from "./kmeans-model.js";
import { assessSearch, peak, singleStartWinners } from "./cluster-selection.js";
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
  const top=within?null:peak(points.filter(m=>m.k<=limit),metric);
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
      fmt(values[i],within?1:2),c,16,"middle",750);
    label.setAttribute("class","height-text");
    if(moving) appear(g,pace*i,200);
  });
  note(scene,within?"Number of centres k":"Number of centres k   ·   undefined at k = 1");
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

function nullPlot(panels,decision,moving) {
  const observed=decision.best.ch;
  const scene=plot(panels,"Reference maxima","One dot per search",
    "Each dot represents the largest CH from a separate simulated data set. Observed maximum "+fmt(observed)+".");
  const x=v=>56+v*4.52;
  const ticks=[0,20,40,60,80,100];
  ticks.forEach(t=>{
    line(scene,x(t),91,x(t),273);
    text(scene,x(t),296,t,muted,17);
  });
  line(scene,56,273,x(ticks.at(-1)),273,muted,1.4);
  // Stack dots in narrow score bins. Preserve the full range up to the water maximum.
  const bins=new Map();
  nullMaxima.forEach((v,i)=>{
    const column=Math.round(v);
    const level=bins.get(column)||0;
    bins.set(column,level+1);
    const point=svg(scene,"circle",{"data-reference":i+1,cx:x(column),
      cy:269-level*2.08,r:1.4,fill:teal});
    svg(point,"title",{},"Maximum CH "+fmt(v,3));
    if(moving) appear(point,4*i,130);
  });
  text(scene,42,29,"Simulated range",teal,18,"start");
  text(scene,42,57,fmt(Math.min(...nullMaxima))+" – "+fmt(Math.max(...nullMaxima)),teal,21,"start",730);
  const g=svg(scene,"g",{"data-observed":fmt(observed)});
  text(g,505,29,"Water samples",brick,18,"end");
  text(g,505,57,"max CH = "+fmt(observed),brick,21,"end",730);
  const bar=line(g,x(observed),273,x(observed),89,brick,3);
  svg(g,"circle",{cx:x(observed),cy:89,r:6,fill:brick});
  if(moving){appear(g,920);trace(bar,950,650);}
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
  const xs=[30,120,240,350,479];
  row(scene,["k","WSS","Mean ARI","CH","Best repeats"],xs,25,muted,17);
  line(scene,12,45,538,45);
  models.forEach(({k,fit,ari,ch,hits},i)=>{
    const g=svg(scene,"g",{"data-candidate":k});
    const y=62+28*i;
    const winner=k===decision.selected;
    if(winner||i%2===1)rect(g,12,y-13,526,26,blend(winner?brick:muted,winner?17:5),2);
    row(g,[k,fmt(fit.final.wss,1),ari===null?"—":fmt(ari,3),ch===null?"—":fmt(ch),
      hits+" / "+starts],xs,y,winner?brick:ink,18);
    if(moving)appear(g,115*i);
  });
  note(scene,"Mean ARI compares all pairs of fits.");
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
  if(entry.route!=="kmeans-count") return drawExample(host,panels,entry,moving);
  const results=estimates();
  const decision=assessSearch(results,nullMaxima);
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
      singleStarts(panels,results,moving);
      curve(panels,results,"ch",10,false);
      explain(host,entry,"One start per k versus 50 starts per k","\\mathrm{CH}(5)-\\mathrm{CH}(2)\\approx0.31");
      break;
    case "global":
      nullPlot(panels,decision,moving);
      nullResult(panels,decision,moving);
      explain(host,entry,"Test the whole search once",
        "p=\\frac{1+"+decision.above+"}{1+"+nullMaxima.length+"}="+fmt(decision.p,3));
      break;
    case "choice":
      decisionTable(panels,results,decision,moving);
      explain(host,entry,"Check the finer groups on new samples",
        "\\mathrm{CH}(5)\\approx96.00\\qquad\\mathrm{CH}(2)\\approx95.69");
      break;
  }
}
