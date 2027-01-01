document.addEventListener("DOMContentLoaded",()=>{
  const cards=[...document.querySelectorAll("#lessons .section-grid > article")];
  const search=document.getElementById("lessonSearch"), status=document.getElementById("lessonSearchStatus");
  const normalize=x=>String(x).replace(/[\u064B-\u065F\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").trim().toLowerCase();
  const index=[...document.querySelectorAll(".lesson-index nav a")];
  const texts=new Map(cards.map(c=>[c.id,normalize(c.textContent)]));
  const refresh=()=>{
    const q=normalize(search.value);
    let count=0;
    cards.forEach(c=>{const match=!q||q.split(/\s+/).every(term=>texts.get(c.id).includes(term));c.hidden=!match;if(match)count++;});
    index.forEach(link=>{const card=document.getElementById(link.hash.slice(1));link.hidden=card?.hidden||false;});
    status.hidden=!q;status.textContent=count?"الدروس المطابقة: "+count:"ما لقينا درسًا بهذا البحث؛ جرب كلمة ثانية.";
  };
  search?.addEventListener("input",refresh);
  document.querySelectorAll(".lesson-index nav a").forEach(a=>a.addEventListener("click",()=>{if(search.value){search.value="";refresh();}}));
  for(const lesson of document.querySelectorAll(".lesson-mini")){
    const buttons=[...lesson.querySelectorAll(".lesson-choice")],feedback=lesson.querySelector(".lesson-feedback"),reset=lesson.querySelector(".lesson-reset");
    buttons.forEach(b=>b.addEventListener("click",()=>{
      const ok=b.dataset.correct==="true";
      buttons.forEach(x=>{x.disabled=true;if(x.dataset.correct==="true")x.classList.add("correct");});
      if(!ok)b.classList.add("incorrect");
      feedback.hidden=false;feedback.textContent=(ok?"صحيح! ":"محاولة جيدة. ")+feedback.dataset.explanation;reset.hidden=false;
    }));
    reset.addEventListener("click",()=>{buttons.forEach(b=>{b.disabled=false;b.classList.remove("correct","incorrect")});feedback.hidden=true;reset.hidden=true;});
  }
});
