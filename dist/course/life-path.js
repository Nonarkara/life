// The life so far, drawn beside the next decision: recorded health and wellbeing from birth to
// today, and the five years being decided now. Only recorded chapters are drawn; the coming band
// stays empty because nobody has lived it yet.
export function pathRows(s){
 const rows=[];
 for(const r of s.history??[]){if(!Number.isFinite(r.age)||!Number.isFinite(r.health)||!Number.isFinite(r.wellbeing)||r.age>s.age)continue;if(rows.at(-1)?.age===r.age)rows.pop();rows.push({age:r.age,health:r.health,wellbeing:r.wellbeing});}
 return rows;
}
// Two level lines say nothing. The record is drawn once a life has bent: four chapters lived, and one
// of the two moved far enough to be seen. Until then the paper under the plan is left empty on purpose.
export function hasBent(rows){
 const moved=k=>Math.max(...rows.map(r=>r[k]))-Math.min(...rows.map(r=>r[k]));
 return rows.length>=4&&Math.max(moved('health'),moved('wellbeing'))>=10;
}
export function renderLifePath(root,s,t=x=>x){
 const rows=pathRows(s);root.replaceChildren();root.hidden=!hasBent(rows)||s.stage!=='review';if(root.hidden)return;
 const NS='http://www.w3.org/2000/svg',el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const svg=document.createElementNS(NS,'svg'),end=Math.min(80,s.age+5),X=a=>a/end*100,Y=v=>100-Math.max(0,Math.min(100,v));
 const put=(tag,cls,at)=>{const n=document.createElementNS(NS,tag);n.setAttribute('class',cls);for(const [k,v] of Object.entries(at))n.setAttribute(k,v);n.setAttribute('vector-effect','non-scaling-stroke');svg.append(n);};
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');
 svg.setAttribute('aria-label',t('Your life so far')+' · '+rows.map(r=>`${r.age}: ${t('Health')} ${Math.round(r.health)}, ${t('Wellbeing')} ${Math.round(r.wellbeing)}`).join(' · '));
 put('path','path-mid',{d:'M0 50H100'});
 for(const key of ['wellbeing','health'])put('polyline','path-'+key,{points:rows.map(r=>X(r.age).toFixed(2)+','+Y(r[key]).toFixed(2)).join(' '),fill:'none'});
 const plot=el('div','path-plot'),last=rows.at(-1);
 // The key stands in the title line with today's figures, so no name ever sits on a line.
 const title=el('h3','path-title',t('Your life so far')),key=el('p','path-key');
 for(const [k,label] of [['health','Health'],['wellbeing','Wellbeing']])key.append(el('span','path-name path-name-'+k,t(label)+' '+Math.round(last[k])));
 const ages=el('div','path-ages');ages.setAttribute('aria-hidden','true');
 for(const [a,cls] of [[0,'first'],[s.age,'now'],...(end>s.age?[[end,'last']]:[])]){const n=el('span',cls,String(a));n.style.left=X(a)+'%';ages.append(n);}
 plot.append(svg);for(const k of ['wellbeing','health']){const dot=el('span','arc-dot');dot.style.left=X(last.age)+'%';dot.style.top=Y(last[k])+'%';plot.append(dot);}root.append(title,key,plot,ages);
}
