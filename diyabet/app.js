"use strict";
const $=id=>document.getElementById(id);
const views=["setup","exam","results"];
const KEY="bes303-diyabet-sinav-v2";
const byId=new Map(QUESTION_BANK.map(q=>[q.id,q]));
const topics=[...new Set(QUESTION_BANK.map(q=>q.topic))];
let state=null, result=null;
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function show(v){views.forEach(id=>$(id).hidden=id!==v);window.scrollTo(0,0);}
function shuffle(a){let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){/* storage can be disabled */}}
function read(){try{let s=JSON.parse(localStorage.getItem(KEY));if(!s||!Array.isArray(s.items)||!s.items.length||s.items.some(it=>!byId.has(it.id)||!Array.isArray(it.order)||it.order.length!==5))return null;return s;}catch(e){return null;}}
function erase(){try{localStorage.removeItem(KEY);}catch(e){}}
function pool(){const t=$("topic").value;return QUESTION_BANK.filter(q=>t==="all"||(t==="diabetes"&&q.topic!=="Çıkmış – diğer konular")||(t==="past"&&q.topic.startsWith("Çıkmış"))||q.topic===t);}
function adjust(){
 const n=pool().length, mode=$("countMode").value;
 $("customField").hidden=mode!=="custom";$("rangeMin").hidden=$("rangeMax").hidden=mode!=="random";
 ["custom","minCount","maxCount"].forEach(id=>$(id).max=n);
 $("setupStatus").textContent="Seçili konuda "+n+" soru var. Daha büyük sayı seçerseniz mevcut soruların tamamı kullanılır.";
}
function count(){
 const n=pool().length,mode=$("countMode").value;
 const val=id=>Number($(id).value);
 const clamp=x=>Math.min(n,Math.max(1,Math.floor(x)));
 if(mode==="custom"){let x=val("custom");if(!Number.isInteger(x)||x<1){alert("Pozitif bir tam sayı girin.");return 0;}return clamp(x);}
 if(mode==="random"){let a=val("minCount"),b=val("maxCount");if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a){alert("Geçerli bir soru sayısı aralığı girin.");return 0;}a=clamp(a);b=clamp(b);return a+Math.floor(Math.random()*(b-a+1));}
 if(mode==="all")return n;return clamp(Number(mode));
}
function begin(list){state={items:shuffle(list).map(q=>({id:q.id,order:shuffle([0,1,2,3,4]),answer:null})),position:0,elapsed:0,started:Date.now()};save();show("exam");render();}
function elapsed(){return state.elapsed+(state.started?Date.now()-state.started:0);}
function clock(ms){const seconds=Math.max(0,Math.floor(ms/1000));return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");}
function render(){
 const i=state.position,it=state.items[i],q=byId.get(it.id),n=state.items.length;
 const done=state.items.filter(x=>x.answer!==null).length;
 $("position").textContent="Soru "+(i+1)+" / "+n;$("clock").textContent=clock(elapsed());$("bar").style.width=(done/n*100)+"%";
 $("qtopic").textContent=q.topic;$("stem").textContent=q.q;
 $("options").replaceChildren(el("legend","Cevap seçenekleri","sr"));
 it.order.forEach((option,j)=>{const label=el("label",undefined,"choice"+(it.answer===option?" selected":""));const input=el("input");input.type="radio";input.name="answer";input.checked=it.answer===option;input.addEventListener("change",()=>{it.answer=option;save();render();$("options").querySelectorAll("input")[j].focus();});label.append(input,el("span",String.fromCharCode(65+j)+".","letter"),el("span",q.options[option]));$("options").append(label);});
 $("answered").textContent=done+" / "+n+" cevaplandı";$("nav").replaceChildren();
 state.items.forEach((x,j)=>{const b=el("button",String(j+1),[x.answer!==null?"done":"",j===i?"current":""].join(" "));b.type="button";b.setAttribute("aria-label","Soru "+(j+1)+(x.answer!==null?", cevaplandı":""));if(j===i)b.setAttribute("aria-current","step");b.addEventListener("click",()=>go(j));$("nav").append(b);});
 $("prev").disabled=i===0;$("clear").disabled=it.answer===null;$("next").textContent=i===n-1?"Sınavı bitir":"Sonraki";
}
function go(i){state.position=i;save();render();$("stem").focus();}
function finish(){let blanks=state.items.filter(x=>x.answer===null).length;if(!confirm(blanks?blanks+" boş soru var. Sınavı bitirmek istiyor musunuz?":"Sınavı bitirmek istiyor musunuz?"))return;
 result={items:state.items.map(x=>({...x})),duration:elapsed()};state=null;erase();show("results");renderResults();}
function renderResults(){
 const items=result.items,n=items.length,d=items.filter(x=>x.answer===byId.get(x.id).correct).length,b=items.filter(x=>x.answer===null).length,w=n-d-b;
 $("resultTitle").textContent=Math.round(d/n*100)+" / 100 puan";$("duration").textContent="Geçen süre: "+clock(result.duration)+" · Toplam "+n+" soru";
 $("metrics").replaceChildren();[[d,"Doğru"],[w,"Yanlış"],[b,"Boş"],[n,"Toplam"]].forEach(([v,k])=>{let item=el("div",undefined,"metric");item.append(el("strong",v),el("span",k));$("metrics").append(item);});
 $("topicsResult").replaceChildren();topics.forEach(t=>{const ts=items.filter(x=>byId.get(x.id).topic===t);if(!ts.length)return;let a=ts.filter(x=>x.answer===byId.get(x.id).correct).length;let row=el("div",undefined,"topic-row");row.append(el("span",t),el("strong",a+"/"+ts.length));$("topicsResult").append(row);});
 $("retry").disabled=w+b===0;$("filterReview").value="all";review();
}
function review(){const filter=$("filterReview").value;$("review").replaceChildren();result.items.forEach((it,i)=>{
 let q=byId.get(it.id),ok=it.answer===q.correct;
 if((filter==="wrong"&&ok)||(filter==="correct"&&!ok))return;
 let card=el("article",undefined,"review");card.append(el("h3",(i+1)+". "+q.q));card.append(el("p",ok?"Doğru":it.answer===null?"Boş":"Yanlış","result-status "+(ok?"correct":"incorrect")));
 function opt(a){return a===null?"Cevap verilmedi":String.fromCharCode(65+it.order.indexOf(a))+". "+q.options[a];}
 card.append(el("p","Cevabınız: "+opt(it.answer)),el("p","Doğru cevap: "+opt(q.correct),"correct"),el("p",q.explanation),el("p","Kaynak: "+q.source.replace(/^I:/,"Diyabet I, slayt ").replace(/^II:/,"Diyabet II, slayt ").replace(/^TBT:/,"Tıbbi beslenme tedavisi, slayt ").replace(/^CHO:/,"Karbonhidrat sayımı, slayt "),"source"));$("review").append(card);
 });if(!$("review").children.length)$("review").append(el("p","Bu filtreye uygun soru bulunmuyor.","muted"));}
topics.forEach(t=>{let o=el("option",t+" ("+QUESTION_BANK.filter(q=>q.topic===t).length+" soru)");o.value=t;$("topic").append(o);});
$("countMode").onchange=adjust;$("topic").onchange=adjust;adjust();
$("start").onclick=()=>{let n=count();if(!n)return;if(read()&&!confirm("Kayıtlı sınavınız silinip yeni sınav başlatılacak. Devam edilsin mi?"))return;begin(shuffle(pool()).slice(0,n));};
$("resume").hidden=!read();$("resume").onclick=()=>{state=read();if(!state)return;state.started=Date.now();save();show("exam");render();};
$("prev").onclick=()=>go(state.position-1);$("next").onclick=()=>state.position===state.items.length-1?finish():go(state.position+1);
$("clear").onclick=()=>{state.items[state.position].answer=null;save();render();};
$("finish").onclick=finish;$("pause").onclick=()=>{state.elapsed=elapsed();state.started=null;save();$("resume").hidden=false;show("setup");};
$("restart").onclick=()=>{$("resume").hidden=true;show("setup");};$("retry").onclick=()=>begin(result.items.filter(x=>x.answer!==byId.get(x.id).correct).map(x=>byId.get(x.id)));$("print").onclick=()=>window.print();$("filterReview").onchange=review;
setInterval(()=>{if(state&&state.started&&!$("exam").hidden){$("clock").textContent=clock(elapsed());}},1000);
window.addEventListener("pagehide",()=>{if(state&&state.started){state.elapsed=elapsed();state.started=null;save();}});
