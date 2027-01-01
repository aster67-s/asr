document.addEventListener("DOMContentLoaded",()=>{
 const search=document.getElementById("lessonSearch"), status=document.getElementById("lessonSearchStatus");
 const norm=x=>String(x).replace(/[\u064B-\u065F\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").trim().toLowerCase();
 const ar=x=>String(x).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]);
 const results=document.createElement("div"); results.className="formula-results";results.hidden=true;status.after(results);
 const records=[];
 document.querySelectorAll("#lessons article").forEach(card=>{
   let n=0;
   const items=card.querySelectorAll(":scope > .law-box, :scope > .angle-demo, :scope > .solid-grid .solid-item, :scope > p + .formula-action");
   items.forEach(el=>{
     if(!el.id)el.id=card.id+"-law-"+(++n);
     const heading=el.querySelector("h4,h5")?.textContent.trim()||el.previousElementSibling?.textContent.trim()||card.querySelector("h3").textContent;
     records.push({el,heading,lesson:card.querySelector("h3").textContent,terms:norm(heading+" "+el.textContent+" "+card.querySelector("h3").textContent)});
   });
 });
 function refresh(){
   const q=norm(search.value);results.replaceChildren();results.hidden=!q;status.hidden=!q;
   if(!q)return;
   const matches=records.filter(r=>q.split(/\s+/).every(term=>r.terms.includes(term)));
   status.textContent=matches.length?"القوانين المطابقة: "+ar(matches.length):"ما لقينا قانونًا بهذا البحث.";
   matches.forEach(r=>{
     const a=document.createElement("a");a.href="#"+r.el.id;a.className="formula-result";
     const name=document.createElement("strong");name.textContent=r.heading;const lesson=document.createElement("small");lesson.textContent=r.lesson;a.append(name,lesson);
     a.addEventListener("click",()=>{r.el.classList.add("search-highlight");r.el.tabIndex=-1;setTimeout(()=>{r.el.focus({preventScroll:true});r.el.classList.remove("search-highlight");},2500);});
     results.append(a);
   });
 }
 search?.addEventListener("input",refresh);
 document.querySelectorAll(".formula-toggle").forEach(b=>b.addEventListener("click",()=>{const info=b.nextElementSibling;info.hidden=!info.hidden;b.setAttribute("aria-expanded",String(!info.hidden));b.classList.toggle("active",!info.hidden);}));
});
document.addEventListener("DOMContentLoaded",()=>{
 const ar=x=>String(x).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]).replace(".","٫");
 const sides=document.getElementById("polygonSides");
 function polygon(){
  const n=Number(sides.value);const points=Array.from({length:n},(_,i)=>[125+72*Math.sin(2*Math.PI*i/n),85-72*Math.cos(2*Math.PI*i/n)].join(",")).join(" ");
  document.getElementById("polygonShape").setAttribute("points",points);
  document.getElementById("polygonCount").textContent=ar(n);
  document.getElementById("polygonOutput").textContent="مجموع الداخلية: "+ar((n-2)*180)+"° · قياس الداخلية: "+ar(Math.round((n-2)*180/n*10)/10)+"°";
 }
 sides?.addEventListener("input",polygon);if(sides)polygon();
 const angles=document.getElementById("angleDegrees");
 function angle(){
  const n=Number(angles.value),rad=n*Math.PI/180;
  document.getElementById("angleRay").setAttribute("d","M110 90 L"+(110+75*Math.cos(rad))+" "+(90-75*Math.sin(rad)));
  document.getElementById("angleArc").setAttribute("d","M148 90 A38 38 0 "+(n>180?1:0)+" 0 "+(110+38*Math.cos(rad))+" "+(90-38*Math.sin(rad)));
  document.getElementById("angleInteractiveCount").textContent=ar(n)+"°";
  document.getElementById("angleInteractiveType").textContent=n<90?"حادة":n===90?"قائمة":n<180?"منفرجة":n===180?"مستقيمة":"منعكسة";
 }
 angles?.addEventListener("input",angle);if(angles)angle();
});
