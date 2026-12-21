import { chart, explain, svg, rect, text, line, motion, appear, trace,
  fmt, blend, ink, muted, teal, brick, surface } from "./hca-analysis.js";
import { nitrateExample } from "./kmeans-model.js";

const {samples,one,first,second,pairs,shuffles,observed,chance,ari} = nitrateExample();
const panel = (parent,title,detail,alt) => chart(parent,title,detail,550,375,alt);
const xs = i => 103+96*i;
const hue = g => g===0 ? teal : brick;
const assigned = (fit,i) => hue(fit.assignment[i]);
const seedNames = fit => fit.seeds.map(i=>samples[i].label).join(" and ");
function labelRow(scene,labels,positions,y,colour=ink,size=19) {
  labels.forEach((v,j)=>text(scene,positions[j],y,v,colour,size));
}
function grow(bar,x,moving,delay) {
  if(!moving) return;
  bar.style.transformOrigin=x+"px 0";
  motion(bar,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],650,delay);
}

function nitratePlot(panels,fit,previous,moving) {
  const title=fit===one?"One overall mean":"Start from "+seedNames(fit);
  const scene=panel(panels,title,"Nitrate in mg/L","Samples A to E have nitrate levels 1, 3, 5, 7 and 9. Each vertical line goes to its fitted mean.");
  const y=v=>289-25*v;
  for(let v=1;v<=9;v+=2) {
    line(scene,56,y(v),531,y(v));
    text(scene,39,y(v),v,muted,17);
  }
  samples.forEach(({label,values:[v]},i)=>{
    const x=xs(i), c=assigned(fit,i), centre=fit.centres[i];
    const g=svg(scene,"g",{"data-nitrate":label});
    const end=y(centre);
    const start=previous ? y(previous.centres[i]) : y(v);
    const gap=end-y(v);
    if(gap){
      const segment=line(g,x,y(v),x,end,c,3);
      segment.setAttribute("stroke-dasharray","5 4");
      segment.style.transformOrigin=x+"px "+y(v)+"px";
      if(moving)motion(segment,[{transform:"scaleY("+((start-y(v))/gap)+")"},{transform:"none"}],750,130);
    }
    const bar=line(g,x-47,end,x+47,end,c,4);
    if(moving)motion(bar,[{transform:"translateY("+(start-end)+"px)"},{transform:"none"}],750,130);
    const dot=svg(g,"circle",{cx:x,cy:y(v),r:10,fill:c,stroke:surface,"stroke-width":2});
    if(moving && previous && assigned(previous,i)!==c)
      motion(dot,[{fill:assigned(previous,i)},{fill:c}],550,310);
    text(g,x,306,label,c,21,"middle",750);
    if(fit===second && i===2) {
      const ring=svg(g,"circle",{cx:x,cy:y(v),r:18,fill:"none",stroke:c,"stroke-width":2.5});
      if(moving)trace(ring,780,560);
    }
  });
  const key=fit===second?"C moves to the group with D and E.":"Dots show readings. Lines show group means.";
  text(scene,275,348,key,ink,18);
}

function squaredErrors(panels,fit,moving) {
  const scene=panel(panels,"Within-cluster sum of squares","WSS","Square each distance to the assigned mean and add all five squares.");
  const cols=[62,182,302,448];
  labelRow(scene,["Sample","Reading","Mean","Squared gap"],cols,31,muted,18);
  line(scene,15,54,535,54);
  samples.forEach(({label,values:[v]},i)=>{
    const group=svg(scene,"g",{"data-square":fit.squares[i]});
    const c=assigned(fit,i), y=81+45*i;
    rect(group,14,y-20,522,40,blend(c,10),3);
    labelRow(group,[label,v,fit.centres[i]],cols,y,c,21);
    text(group,cols[3],y,Math.abs(v-fit.centres[i])+"² = "+fit.squares[i],ink,21);
    if(moving)appear(group,850+195*i);
  });
  line(scene,15,294,535,294);
  const sum=text(scene,275,332,"WSS = "+fit.wss+"  (mg/L)²",ink,25,"middle",750);
  if(moving)appear(sum,1950);
}

function wssScene(host,panels,entry,moving) {
  const step=entry.step;
  const fits=[one,first,second];
  const fit=fits[step];
  nitratePlot(panels,fit,fits[step-1],moving);
  squaredErrors(panels,fit,moving);
  explain(host,entry,["One sample, one squared gap","Two centres reduce the error","Same error, different groups"][step],
    "W_{"+fit.counts.length+"}="+fit.squares.join("+")+"="+fit.wss);
}

// Cluster colours are local to a run. Pair decisions depend only on membership.
function twoFits(panels,moving) {
  const scene=panel(panels,"Same five samples","Two K-means fits","ABC and DE in the first fit. AB and CDE in the second. Only C changes groups.");
  [first,second].forEach((fit,t)=>{
    const y=87+151*t;
    text(scene,39,y-55,"Fit "+(t+1)+"   ·   Start from "+seedNames(fit),ink,20,"start",720);
    const group=svg(scene,"g",{});
    const x=i=>87+i*94;
    const boundary=t?2:3;
    [0,boundary].forEach((i,j)=>{
      const count=j?5-boundary:boundary;
      rect(group,x(i)-42,y-34,94*count-10,68,blend(hue(j),15),9);
    });
    samples.forEach(({label},i)=>{
      const c=assigned(fit,i);
      svg(group,"circle",{cx:x(i),cy:y,r:22,fill:blend(c,23),stroke:c,"stroke-width":2.4});
      text(group,x(i),y,label,ink,23,"middle",750);
    });
    if(moving&&t) motion(group,[{transform:"translateY(-151px)",opacity:0},{transform:"none",opacity:1}],850);
  });
  const underline=line(scene,250,284,300,284,brick,4);
  if(moving) trace(underline,950,450);
  text(scene,275,335,"Only C changes sides.",brick,21,"middle",740);
}

function pairTable(panels,all,moving) {
  const scene=panel(panels,"Are they together?",all?"All ten pairs":"Three examples",
    "Yes if two samples share a group. A match can be two yes answers or two no answers.");
  const pos=[58,183,312,456];
  labelRow(scene,["Pair","Fit 1","Fit 2","Match?"],pos,25,muted,19);
  line(scene,16,45,534,45);
  const rows=all?pairs:pairs.slice(0,3);
  rows.forEach(({name,a,b,agree},i)=>{
    const g=svg(scene,"g",{"data-pair":name,"data-match":String(agree)});
    const y=all?62+i*27.5:90+76*i;
    const height=all?26:60;
    const c=agree?teal:brick;
    rect(g,16,y-height/2,518,height,blend(c,agree?13:7),3);
    const word=value=>value?"Yes":"No";
    labelRow(g,[name,word(a),word(b)],pos,y,ink,all?18:22);
    const verdict=text(g,456,y,word(agree),c,all?18:22,"middle",800);
    if(moving) {
      const t=all?i*205:850+i*820;
      appear(g,t,260);
      appear(verdict,t+(all?180:450),210);
    }
  });
  const caption=text(scene,275,all?347:323,all?observed+" of "+pairs.length+" pairs agree":"Two “No” answers also count as a match.",ink,all?21:18,"middle",700);
  if(moving)appear(caption,all?2340:3320);
}

// A complete enumeration is more tangible than a null probability formula
// and includes both the observed split and the original split.
function chanceScene(panels,moving) {
  const scene=panel(panels,"Keep fit 1 fixed","ABC  |  DE","Assign two of the five samples to one group and the rest to the other. Count pair matches with fit 1.");
  labelRow(scene,["Pair","Other three","Matches with fit 1"],[60,194,408],25,muted,18);
  line(scene,14,44,536,44);
  shuffles.forEach(({name,rest,matches},i)=>{
    const g=svg(scene,"g",{"data-shuffle":name});
    const y=62+27.5*i;
    if(i===0||i===9)rect(g,14,y-13,522,26,blend(i===0?brick:teal,14),3);
    labelRow(g,[name,rest],[60,194],y,ink,18);
    rect(g,302,y-7,matches*17,14,teal,2);
    text(g,505,y,matches,ink,18);
    if(moving)appear(g,220*i);
  });
  text(scene,275,347,"AB gives fit 2. DE reproduces fit 1.",ink,18);
  const avg=panel(panels,"Which pairs agree?","Teal marks a match",
    "Each split is equally likely. The mean is 5.2 matching pairs out of ten.");
  const column=j=>86+46*j;
  pairs.forEach(({name},j)=>text(avg,column(j),25,name,muted,17));
  line(avg,14,44,536,44);
  const sum=shuffles.reduce((s,d)=>s+d.matches,0);
  shuffles.forEach(({name,agreement},i)=>{
    const strip=svg(avg,"g",{"data-split":name});
    const y=62+27.5*i;
    text(strip,34,y,name,ink,18);
    agreement.forEach((match,j)=>{
      const cell=rect(strip,column(j)-20,y-11,40,22,match?teal:blend(muted,10),3);
      cell.dataset.agrees=String(match);
      if(match)text(strip,column(j),y,"✓",surface,17,"middle",750);
    });
    if(moving)appear(strip,i*220+110);
  });
  const result=text(avg,275,347,sum+" matches ÷ 10 splits = "+chance,teal,21,"middle",750);
  if(moving)appear(result,2430);
}

function adjustScene(panels,moving) {
  const scale=panel(panels,"Matches out of ten","Same group sizes","The observed result is 6. With chance at 5.2 and a maximum of 10 the improvement is 0.8 out of 4.8.");
  const x=v=>47+45.6*v;
  const gain=observed-chance, room=pairs.length-chance;
  [["Expected by chance",chance,muted],["Observed",observed,teal],["Perfect agreement",pairs.length,brick]].forEach(([name,v,c],i)=>{
    const y=69+94*i;
    text(scale,47,y-27,name,c,20,"start",730);
    text(scale,504,y-27,v,ink,21,"end");
    rect(scale,47,y,456,21,blend(muted,10),3);
    grow(rect(scale,47,y,x(v)-47,21,c,3),47,moving,i*390);
  });
  line(scale,x(chance),60,x(chance),295,ink,2).setAttribute("stroke-dasharray","4 4");
  text(scale,275,338,"The dashed line marks chance agreement.",ink,18);
  const result=panel(panels,"Adjusted Rand index","ARI","Subtract chance, then divide by the largest possible improvement.");
  const width=450;
  text(result,48,42,"Possible improvement",ink,21,"start");
  text(result,500,42,"10 − 5.2 = "+fmt(room,1),brick,21,"end",720);
  grow(rect(result,48,66,width,22,brick,3),48,moving,1350);
  text(result,48,137,"Actual improvement",ink,21,"start");
  text(result,500,137,"6 − 5.2 = "+fmt(gain,1),teal,21,"end",720);
  grow(rect(result,48,161,width*gain/room,22,teal,3),48,moving,1950);
  const score=text(result,275,255,"ARI = "+fmt(gain,1)+" / "+fmt(room,1)+" ≈ "+fmt(ari,2),teal,27,"middle",760);
  if(moving)appear(score,2650);
  text(result,275,329,"0 = chance agreement     ·     1 = perfect",ink,18);
}

function ariScene(host,panels,entry,moving) {
  if(entry.stepKey==="chance") {
    chanceScene(panels,moving);
    explain(host,entry,"Allow for chance","\\text{Expected RI}=\\frac{5.2}{10}=0.52");
  } else if(entry.stepKey==="adjust"){
    adjustScene(panels,moving);
    explain(host,entry,"Compare the gain with what was possible",
      "\\mathrm{ARI}=\\frac{\\text{observed}-\\text{expected}}{\\text{perfect}-\\text{expected}}");
  } else {
    const all=entry.stepKey==="rand";
    twoFits(panels,moving&&!all);
    pairTable(panels,all,moving);
    if(all)explain(host,entry,"The Rand index","\\mathrm{RI}=\\frac{6}{10}=0.60");
    else explain(host,entry,"Same group or different groups?","\\binom{5}{2}=\\frac{5\\times4}{2}=10\\ \\text{pairs}");
  }
}

// The one-response, fixed-membership comparison provides the F-ratio analogy.
// No ordinary F probability is computed after fitting the memberships.
function nestedScene(host,panels,entry,moving) {
  const ratio=entry.stepKey==="ratio";
  const scene=panel(panels,"Same five nitrate readings","One mean or two?",
    "A shared mean gives WSS 40. Two separate means give WSS 10. Setting both group means equal recovers the first model.");
  const w1=one.wss, w2=first.wss, gain=w1-w2;
  for (const [j,fit] of [one,first].entries()){
    const top=25+161*j;
    text(scene,35,top,j?"Separate means":"Shared mean",ink,20,"start",700);
    text(scene,515,top,"WSS = "+fit.wss,ink,20,"end",700);
    samples.forEach(({label,values:[v]},i)=>{
      const x=75+i*100;
      const c=assigned(fit,i);
      text(scene,x,top+39,label+"  "+v,muted,19);
      const mark=svg(scene,"g",{});
      rect(mark,x-48,top+65,96,44,blend(c,16),4);
      text(mark,x,top+87,fit.centres[i],c,22,"middle",750);
      if(j&&moving&&!ratio)motion(mark,[{transform:"translateY(-161px)",opacity:0},{transform:"none",opacity:1}],850,i*110);
    });
  }
  text(scene,275,341,"Equal group means give the shared model.",ink,19);
  if(!ratio){
    const bars=panel(panels,"Squared error","Lower is a closer fit","Going from one mean to two saves 30. Giving every sample its own centre fits every reading exactly.");
    [["One centre",w1,muted],["Two centres",w2,teal],["Five centres",0,brick]].forEach(([name,w,c],i)=>{
      const y=43+i*95;
      text(bars,42,y,name,ink,21,"start");
      text(bars,507,y,w,c,22,"end",750);
      rect(bars,42,y+23,465,22,blend(muted,10),3);
      if(w>0)grow(rect(bars,42,y+23,465*w/w1,22,c,3),42,moving,500+i*650);
    });
    text(bars,275,341,"One centre per sample leaves no error.",brick,18);
    explain(host,entry,"How much error did the extra mean remove?","W_1-W_2=40-10=30");
  } else {
    const score=panel(panels,"The nested F ratio","n = 5 samples, k = 2 means","The gain per additional mean is 30. The remaining error per residual degree of freedom is 10 divided by 3.");
    const extra=first.counts.length-one.counts.length;
    const df=samples.length-first.counts.length;
    const ch=(gain/extra)/(w2/df);
    [["Gain per extra mean","(40 − 10) / (2 − 1) = 30",teal],
     ["Error per residual degree of freedom","10 / (5 − 2) = 10 / 3",brick],
     ["Caliński–Harabasz score","CH(2) = 30 / (10 / 3) = "+ch,ink]].forEach(([label,value,c],i)=>{
      const g=svg(score,"g",{}), y=41+i*99;
      text(g,32,y,label,c,20,"start",720);
      text(g,32,y+40,value,ink,23,"start");
      if(i<2)line(g,32,y+68,518,y+68);
      if(moving)appear(g,i*760);
    });
    text(score,275,344,"The gain is 9 times the residual mean square.",ink,18);
    explain(host,entry,"Why we call CH a pseudo-F score","\\mathrm{CH}(k)=\\frac{(W_1-W_k)/(k-1)}{W_k/(n-k)}");
  }
}

export function drawExample(host,panels,entry,moving) {
  if(entry.route==="kmeans-test") return wssScene(host,panels,entry,moving);
  if(entry.route==="kmeans-ari") return ariScene(host,panels,entry,moving);
  return nestedScene(host,panels,entry,moving);
}
