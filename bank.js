/* ASTER bank prototype. Local-only state; sample data isolated from reviewed bank.
   The existing assistant, lessons, theme, footer and navigation implementation remain intact. */
(() => {
  "use strict";
  const root = document.getElementById("bankPrototype");
  if (!root) return;
  const LESSONS = [
    ["angleLesson","الزوايا والمستقيمات","∠"],["polygonLesson","المضلعات","⬡"],["triangleLesson","المثلثات","△"],
    ["quadLesson","الأشكال الرباعية","◇"],["squareLesson","المربع","□"],["rectangleLesson","المستطيل","▭"],
    ["parallelogramLesson","المعين ومتوازي الأضلاع","▱"],["trapezoidLesson","شبه المنحرف","⏢"],
    ["shadedLesson","المساحات المظللة","◩"],["circleLesson","الدائرة","○"],
    ["solidsLesson","المجسمات والحجوم","▧"],["coordinateLesson","الهندسة الإحداثية","⊕"]
  ];
  const lessonNames = new Map(LESSONS.map(([id,name]) => [id,name]));
  const difficultyNames = {easy:"سهل",medium:"متوسط",hard:"متقدم"};
  const arab = n => String(n).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
  const letters = ["أ","ب","ج","د","هـ","و"];
  const storageKey = "aster.bank.private.v1";
  let data = {verified:[],demo:[]}, ready = false, pending = null, loadError = false;
  let mode = "verified", view = "landing", session = null;
  let filters = {query:"",difficulty:"all",kind:"lesson"};
  let saved = {verified:{mistakes:{}},demo:{mistakes:{}}};
  try {
    const old = JSON.parse(localStorage.getItem(storageKey)||"null");
    if (old && typeof old === "object") for(const name of ["verified","demo"]) {
      if(old[name] && old[name].mistakes && typeof old[name].mistakes === "object") {
        saved[name].mistakes = Object.fromEntries(Object.entries(old[name].mistakes).filter(([k,v]) => /^[a-z0-9-]+$/.test(k) && typeof v==="string"));
      }
    }
  } catch (_) {}
  const persist = () => { try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch(_){} };
  const normalize = s => String(s).normalize("NFKC").replace(/[\u064B-\u065F\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").trim().toLowerCase();
  function checkedData(raw,expected) {
    if(!raw || raw.schemaVersion!==1 || raw.dataset!==expected || !Array.isArray(raw.questions)) throw Error("Invalid dataset");
    const ids = new Set(), valid = [];
    for(const q of raw.questions) {
      if(!q||typeof q.id!=="string"||! /^[a-z0-9-]+$/.test(q.id)||ids.has(q.id)||!lessonNames.has(q.lessonId)||!Object.hasOwn(difficultyNames,q.difficulty)) throw Error("Invalid question identity");
      if(typeof q.prompt!=="string"||!q.prompt.trim()||typeof q.topic!=="string"||!q.topic.trim()||typeof q.explanation!=="string"||!q.explanation.trim()) throw Error("Missing question text");
      if(!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>6||q.choices.some(c=>!c||typeof c.id!=="string"||typeof c.text!=="string"||!c.text.trim())||new Set(q.choices.map(c=>c.id)).size!==q.choices.length||!q.choices.some(c=>c.id===q.correctChoiceId)) throw Error("Invalid choices");
      if(!q.source||typeof q.source.label!=="string"||!q.source.label.trim()||typeof q.source.kind!=="string"||(expected==="demo" ? q.source.kind!=="original-demo" : !["original-reviewed","licensed","public-domain","user-provided"].includes(q.source.kind))) throw Error("Invalid source metadata");
      if(q.diagram) {
        const d=q.diagram,positive=n=>Number.isFinite(n)&&n>0;
        if(!((d.type==="rightTriangle"&&positive(d.vertical)&&positive(d.horizontal)&&typeof d.hypotenuseLabel==="string")||(d.type==="radiusCircle"&&positive(d.radius))))throw Error("Unknown diagram");
      }
      ids.add(q.id);valid.push(q);
    }
    return valid;
  }
  async function load() {
    if(ready) return;
    if(pending)return pending;
    pending = (async()=>{
      try {
        for(const [file,kind] of [["bank-data.json","verified"],["bank-demo.json","demo"]]){
          const embedded=document.getElementById("bank-data-"+kind);
          if(embedded){data[kind]=checkedData(JSON.parse(embedded.textContent),kind);continue;}
          const res=await fetch(file+"?v=20270101r6",{cache:"no-store"});
          if(!res.ok)throw Error("Dataset unavailable");
          data[kind]=checkedData(await res.json(),kind);
        }
        ready=true;
      } catch(_) { loadError=true; data={verified:[],demo:[]}; ready=true; }
    })();
    return pending;
  }
  const el = (tag,cls,content,attrs={})=>{
    const n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;
    for(const [key,value] of Object.entries(attrs)) n.setAttribute(key,String(value));
    return n;
  };
  const add=(parent,...nodes)=>{parent.append(...nodes);return parent;};
  const button=(text,cls,fn,disabled=false,attrs={})=>{
    const n=el("button",cls,text,{type:"button",...attrs});n.disabled=disabled;n.addEventListener("click",fn);return n;
  };
  const heading=(text)=>el("h1","",text,{tabindex:"-1"});
  const link=(text,href,cls="")=>el("a",cls,text,{href});
  const currentQuestions=()=>data[mode];
  const findQuestion=id=>currentQuestions().find(q=>q.id===id);
  const choiceText=(q,id)=>q.choices.find(c=>c.id===id)?.text||"لم تتم الإجابة";
  function focusHeading(){requestAnimationFrame(()=>root.querySelector("h1")?.focus({preventScroll:true}));}
  function scrollTop(){window.scrollTo({top:0,behavior:"instant"});}
  function transition(next){view=next;render();scrollTop();focusHeading();}
  function setMode(next){
    mode=next;session=null;filters={query:"",difficulty:"all",kind:"lesson"};transition(location.hash==="#mistakes"?"mistakes":"landing");
  }
  function crumb(){
    return add(el("div","bank-crumb"),document.documentElement.dataset.bankStandalone==="true"?button("بنك الأسئلة","bank-heading-link",()=>transition("landing")):link("الرئيسية","#home"),el("span","","‹"),button("التدريب","bank-heading-link",()=>{if(location.hash!=="#practice")location.hash="practice";else transition("landing");}),el("span","sample-tag",mode==="demo"?"معاينة تجريبية • أسئلة أصلية محدودة":"بنك الأسئلة • قيد الإعداد"));
  }
  function hero(title,description,kicker,action){
    const text=add(el("div",""),el("span","bank-kicker",kicker),heading(title),el("p","",description));
    const h=add(el("div","bank-hero"),text);if(action)h.append(action);return h;
  }
  function matching(){
    const query=normalize(filters.query);
    const errors=saved[mode].mistakes;
    return currentQuestions().filter(q=>(filters.difficulty==="all"||q.difficulty===filters.difficulty)&&
      (!query||normalize(lessonNames.get(q.lessonId)).includes(query)||normalize(q.topic).includes(query)||normalize(q.prompt).includes(query))&&
      (filters.kind!=="mistakes"||Object.hasOwn(errors,q.id)));
  }
  function demoBanner() {
    const t=add(el("div",""),el("h3","",mode==="demo"?"وضع المعاينة التجريبية":"يتم تجهيز بنك الأسئلة"),el("p","",mode==="demo"?"الأسئلة أمثلة أصلية محدودة لتجربة الواجهة فقط. نتائجها منفصلة عن البنك الفعلي.":"يمكن معاينة سير التدريب بأمثلة أصلية قليلة، دون إضافة بنك أسئلة فعلي."));
    return add(el("div","bank-demo-banner"),t,button(mode==="demo"?"العودة إلى البنك":"تشغيل المعاينة التجريبية","bank-secondary",()=>setMode(mode==="demo"?"verified":"demo"),mode!=="demo"&&!data.demo.length));
  }
  function makeSelect(label,options,value,fn,id){
    const box=el("div","");const l=el("label","",label,{for:id});const s=el("select","",null,{id});
    options.forEach(([k,v])=>{const o=el("option","",v,{value:k});o.selected=k===value;s.append(o);});
    s.addEventListener("change",()=>fn(s.value));return add(box,l,s);
  }
  function filterBar(){
    const bar=el("div","bank-panel bank-filter"), box=el("div","");
    const inp=el("input","",null,{type:"search",id:"bankSearch",placeholder:"مثلاً: المثلثات، الدائرة"});inp.value=filters.query;
    inp.addEventListener("input",()=>{filters.query=inp.value;drawLessonGrid();});
    bar.append(add(box,el("label","","ابحث عن درس",{for:"bankSearch"}),inp));
    bar.append(makeSelect("مستوى الصعوبة",[["all","جميع المستويات"],...Object.entries(difficultyNames)],filters.difficulty,v=>{filters.difficulty=v;drawLessonGrid();},"bankDifficulty"));
    bar.append(makeSelect("نوع التدريب",[["lesson","حسب الدرس"],["mixed","اختبار مختلط"],["mistakes","مراجعة الأخطاء"]],filters.kind,v=>{filters.kind=v;drawLessonGrid();},"bankKind"));
    return bar;
  }
  function drawLessonGrid(){
    const host=root.querySelector("#bankLessonGrid"),sub=root.querySelector("#bankMatches");if(!host||!sub)return;
    host.replaceChildren();
    let match=matching(), search=normalize(filters.query);
    sub.textContent=match.length?arab(match.length)+" سؤال"+(mode==="demo"?" تجريبي":""):"لا توجد أسئلة متاحة بهذه الخيارات";
    const selected=LESSONS.filter(([id,name])=>!search||normalize(name).includes(search)||match.some(q=>q.lessonId===id));
    const mixed=root.querySelector("#bankMixed");if(mixed)mixed.disabled=!match.length;
    if(filters.kind==="mixed"||filters.kind==="mistakes"){
      const message=filters.kind==="mistakes"?"مراجعة الأسئلة الخاطئة وفق الخيارات الحالية.":"مجموعة تجمع الأسئلة المتاحة وفق مستوى الصعوبة والبحث.";
      host.append(add(el("div","bank-panel bank-tile"),el("div","glyph",filters.kind==="mistakes"?"↻":"✦"),el("h3","",filters.kind==="mistakes"?"مراجعة الأخطاء":"اختبار مختلط"),el("p","",message),button(match.length?"ابدأ ←":"غير متاح","tile-link",()=>start(match,filters.kind==="mistakes"?"مراجعة الأخطاء":"اختبار مختلط"),!match.length)));
      return;
    }
    for(const [id,name,glyph] of selected){
      const qs=match.filter(q=>q.lessonId===id);
      const tile=add(el("article","bank-panel bank-tile"),el("div","glyph",glyph,{"aria-hidden":"true"}),el("h3","",name),el("p","",qs.length?arab(qs.length)+" سؤال"+(mode==="demo"?" تجريبي":""):"لا توجد أسئلة متاحة"));
      tile.append(button(qs.length?"ابدأ ←":"غير متاح","tile-link",()=>start(qs,name),!qs.length,{"aria-label":qs.length?"ابدأ تدريب "+name:"لا توجد أسئلة متاحة في "+name}));host.append(tile);
    }
    if(!selected.length)host.append(add(el("div","bank-panel"),el("p","","لم نجد درسًا مطابقًا للبحث."),button("مسح البحث","bank-secondary",()=>{filters.query="";root.querySelector("#bankSearch").value="";drawLessonGrid();})));
  }
  function landing(){
    const mixed=button("✦ اختبار مختلط","bank-action",()=>start(matching(),"اختبار مختلط"),false,{id:"bankMixed"});
    root.append(hero("بنك الأسئلة الهندسية","التدريب حسب الدرس ومستوى الصعوبة، أو من خلال اختبار مختلط.","ASTER • QUESTION BANK",mixed),demoBanner());
    if(session&&session.mode===mode&&!session.finished){
      root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","تدريب غير مكتمل"),el("p","",session.title+" • "+arab(checkedCount())+" من "+arab(session.ids.length)+" تمت الإجابة")),button("متابعة التدريب","bank-action",()=>transition("solve"))));
    }
    root.append(filterBar(),add(el("div","bank-row"),el("h2","","التدريب حسب الدرس"),el("span","bank-row-sub","",{"id":"bankMatches",role:"status"})),el("div","bank-grid",null,{id:"bankLessonGrid"}));
    drawLessonGrid();
    root.append(el("p","bank-tip","يُحفظ سجل الأخطاء في هذا المتصفح فقط. لا توجد حسابات أو رسوم."));
  }
  function start(qs,title){
    if(!qs.length)return;
    session={mode,ids:qs.map(q=>q.id),title,index:0,answers:{},selected:{},finished:false};
    if(location.hash!=="#practice") {history.replaceState(null,"","#practice");updateNav();}
    transition("solve");
  }
  const svgNS="http://www.w3.org/2000/svg";
  function svgNode(tag,attrs,text){
    const n=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!=null)n.textContent=text;return n;
  }
  function diagram(q){
    if(!q.diagram)return null;
    const d=q.diagram, svg=svgNode("svg",{viewBox:"0 0 300 180",role:"img","aria-label":q.prompt});
    const text=(x,y,t,anchor="middle")=>svgNode("text",{x,y,"text-anchor":anchor},t);
    if(d.type==="rightTriangle"){
      const scale=Math.min(145/d.horizontal,108/d.vertical),v=d.vertical*scale,h=d.horizontal*scale;
      const x=150-h/2,y=144,top=y-v,right=x+h,m=Math.min(15,v*.25,h*.25);
      svg.append(svgNode("path",{class:"outline",d:"M"+x+" "+y+" L"+x+" "+top+" L"+right+" "+y+" Z"}),svgNode("path",{class:"mark",d:"M"+x+" "+(y-m)+" H"+(x+m)+" V"+y}),text(x-10,top+v/2,arab(d.vertical),"end"),text(x+h/2,y+22,arab(d.horizontal)),text(x+h*.53+5,top+v*.53-9,d.hypotenuseLabel));
    }else {
      const x=150,y=90,r=67;
      svg.append(svgNode("circle",{class:"outline",cx:x,cy:y,r}),svgNode("line",{class:"mark",x1:x,y1:y,x2:x+r,y2:y}),svgNode("circle",{cx:x,cy:y,r:3,fill:"currentColor"}),text(x+r*.52,y-9,arab(d.radius)));
    }
    return add(el("div","q-diagram"),svg);
  }
  function checkedCount(){return session?Object.keys(session.answers).length:0;}
  function solve(focusId){
    if(!session||session.mode!==mode||!session.ids.length){view="landing";landing();return;}
    const q=findQuestion(session.ids[session.index]);if(!q){session=null;view="landing";landing();return;}
    const checked=Object.hasOwn(session.answers,q.id), selected=session.selected[q.id], total=session.ids.length;
    const header=el("div","bank-qheader"), title=add(el("div",""),heading(session.title),el("p","","السؤال "+arab(session.index+1)+" من "+arab(total)+" • "+arab(checkedCount())+" تمت الإجابة"));
    title.style.flex="1";
    const progress=el("div","bank-progress",null,{role:"progressbar","aria-valuemin":"0","aria-valuemax":total,"aria-valuenow":checkedCount(),"aria-label":"تقدم التدريب"});
    const bar=el("i","");bar.style.width=(checkedCount()/total*100)+"%";progress.append(bar);title.append(progress);header.append(title,button("العودة إلى البنك","bank-secondary",()=>transition("landing")));
    root.append(header);
    const question=add(el("article","bank-panel question"),add(el("div","q-meta"),el("span","q-pill",difficultyNames[q.difficulty]),el("span","",q.topic)),el("h2","q-title",q.prompt));
    const figure=diagram(q);if(figure)question.append(figure);
    const options=el("div","q-options",null,{role:"group","aria-label":"خيارات الإجابة"});
    q.choices.forEach((c,i)=>{
      const isSelected=selected===c.id, correct=checked&&c.id===q.correctChoiceId, wrong=checked&&isSelected&&!correct;
      const b=button("", "q-option"+(isSelected?" selected":"")+(correct?" correct":"")+(wrong?" incorrect":""),()=>{
        session.selected[q.id]=c.id;render("choice-"+c.id);
      },checked,{"aria-pressed":isSelected,id:"choice-"+c.id,"aria-label":letters[i]+": "+c.text});
      b.append(el("span","letter",letters[i]),el("b","",c.text));
      if(correct||wrong)b.append(el("small","option-mark",correct?"✓ صحيحة":"× غير صحيحة"));
      options.append(b);
    });
    question.append(options);
    if(checked){
      const good=session.answers[q.id]===q.correctChoiceId;
      question.append(add(el("div","bank-feedback"+(good?"":" bad"),null,{role:"status",tabindex:"-1",id:"bankFeedback"}),el("strong","",good?"إجابة صحيحة":"إجابة غير صحيحة"),el("p","",q.explanation)));
    }
    const actions=el("div","q-actions");
    actions.append(button("‹ السابق","bank-secondary",()=>go(session.index-1),session.index===0));
    if(!checked)actions.append(button("تجاوز السؤال","bank-secondary",()=>session.index+1<total?go(session.index+1):finish()));
    if(!checked)actions.append(button("تحقق من الإجابة","bank-action",()=>{
      if(!selected)return;
      session.answers[q.id]=selected;
      if(selected!==q.correctChoiceId)saved[mode].mistakes[q.id]=selected;else delete saved[mode].mistakes[q.id];
      persist();render("bankFeedback");
    },!selected,{id:"bankCheck"}));
    else actions.append(button(session.index+1===total?"عرض النتيجة ←":"التالي ←","bank-action",()=>session.index+1<total?go(session.index+1):finish(),false,{id:"bankNext"}));
    question.append(actions);
    const aside=add(el("aside","bank-panel q-aside"),el("h3","","أسئلة التدريب"),el("p","","انتقل إلى أي سؤال"));
    const nav=el("div","q-nav");session.ids.forEach((id,i)=>{
      const item=findQuestion(id),answer=session.answers[id],current=i===session.index;
      nav.append(button(arab(i+1)+(answer?(answer===item.correctChoiceId?" ✓":" ×"):""),(answer?(answer===item.correctChoiceId?"completed":"incorrect"):"")+(current?" current":""),()=>go(i),false,{"aria-current":current?"step":"false","aria-label":"السؤال "+arab(i+1)}));
    });
    aside.append(nav,add(el("div","q-legend"),el("span","","صحيح"),el("span","","الحالي"),el("span","","لم يُحل")),button("إنهاء التدريب","bank-secondary",finish,false,{id:"bankFinish"}));
    root.append(add(el("div","solve-grid"),question,aside));
    if(focusId)requestAnimationFrame(()=>document.getElementById(focusId)?.focus({preventScroll:true}));
  }
  function go(index){if(index<0||index>=session.ids.length)return;session.index=index;transition("solve");}
  function finish(){session.finished=true;transition("result");}
  function stats(label,n,sub){
    return add(el("div","bank-panel result-stat"),el("p","",label),el("strong","",n),el("p","",sub));
  }
  function reviewItem(q,answer,number){
    const good=answer===q.correctChoiceId, pending=answer===undefined;
    const desc=pending?"لم تتم الإجابة":"إجابتك: "+choiceText(q,answer)+" • الإجابة الصحيحة: "+choiceText(q,q.correctChoiceId);
    const item=add(el("article","bank-panel review-item"),el("span","checkmark"+(!good&&!pending?" bad":""),pending?"–":good?"✓":"×"),add(el("div",""),el("h3","",(number?"السؤال "+arab(number)+" • ":"")+q.topic),el("p","",desc)),el("span","review-link",pending?"لم يُحل":good?"صحيح":"يحتاج مراجعة"));
    const detail=add(el("details",""),el("summary","","عرض السؤال والحل"),el("p","",q.prompt));
    const fig=diagram(q);if(fig)detail.append(fig);
    detail.append(el("p","","الإجابة الصحيحة: "+choiceText(q,q.correctChoiceId)),el("p","",q.explanation));item.append(detail);
    return item;
  }
  function result(){
    if(!session||!session.finished){view="landing";landing();return;}
    const all=session.ids.map(findQuestion).filter(Boolean),checked=all.filter(q=>session.answers[q.id]!==undefined),correct=checked.filter(q=>session.answers[q.id]===q.correctChoiceId),wrong=checked.filter(q=>session.answers[q.id]!==q.correctChoiceId),unanswered=all.length-checked.length;
    root.append(hero("نتيجتك في "+session.title,"مراجعة الإجابات والتدريب على النقاط التي تحتاج إلى تحسين.","ASTER • REVIEW",button("↻ أعد المحاولة","bank-action",()=>start(all,session.title))));
    const percent=all.length?Math.round(correct.length/all.length*100):0;
    root.append(add(el("div","result-top"),stats("النتيجة",arab(percent)+"٪",arab(correct.length)+" من "+arab(all.length)+" أسئلة"),stats("إجابات صحيحة",arab(correct.length),"إجابات تم التحقق منها"),stats("إجابات خاطئة",arab(wrong.length),arab(unanswered)+" لم تتم الإجابة")));
    root.append(add(el("div","bank-row"),el("h2","","مراجعة الإجابات"),el("span","q-pill","الأخطاء أولًا")));
    const ordered=[...wrong,...all.filter(q=>session.answers[q.id]===undefined),...correct], list=el("div","review-list");
    ordered.forEach(q=>list.append(reviewItem(q,session.answers[q.id],session.ids.indexOf(q.id)+1)));root.append(list);
    if(wrong.length)root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","تدريب الأخطاء"),el("p","","إعادة محاولة الأسئلة التي تحتاج إلى مراجعة.")),button("تدريب الأخطاء","bank-action",()=>start(wrong,"مراجعة الأخطاء"))));
    root.append(add(el("div","bank-footer-actions"),button("العودة إلى البنك","bank-secondary",()=>transition("landing")),link("فتح سجل الأخطاء","#mistakes","bank-secondary")));
  }
  function mistakes(){
    const qs=currentQuestions().filter(q=>Object.hasOwn(saved[mode].mistakes,q.id));
    root.append(hero("سجل الأخطاء","مراجعة الأسئلة التي تحتاج إلى مزيد من التركيز. يُحفظ هذا السجل في متصفحك فقط.","ASTER • REVIEW",button("تدريب الأخطاء","bank-action",()=>start(qs,"مراجعة الأخطاء"),!qs.length)),demoBanner());
    if(!qs.length){root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","لا توجد أخطاء مسجلة"),el("p","",mode==="demo"?"سيظهر الخطأ هنا عند التحقق من إجابة غير صحيحة في المعاينة.":"سيظهر الخطأ هنا عند توفر أسئلة والتدرب عليها.")),link("العودة إلى التدريب","#practice","bank-secondary")));return;}
    const list=el("div","review-list");qs.forEach(q=>list.append(reviewItem(q,saved[mode].mistakes[q.id])));root.append(list,add(el("div","bank-footer-actions"),link("العودة إلى التدريب","#practice","bank-secondary")));
    root.append(el("p","bank-tip","يزال السؤال من سجل الأخطاء عند التحقق من الإجابة الصحيحة في محاولة لاحقة."));
  }
  function updateNav(){
    document.querySelectorAll(".navigation a").forEach(a=>{
      const active=a.getAttribute("href")===location.hash&&["#practice","#mistakes"].includes(location.hash);
      a.classList.toggle("current",active);if(active)a.setAttribute("aria-current","page");else if(a.getAttribute("aria-current")==="page")a.removeAttribute("aria-current");
    });
  }
  function render(focusId){
    if(root.hidden)return;
    root.replaceChildren(crumb());
    if(!ready){root.append(el("h1","","جارٍ تحميل بنك الأسئلة…",{role:"status"}));return;}
    if(loadError){root.append(add(el("div","bank-empty"),el("p","","تعذر قراءة ملفات الأسئلة. لا توجد أسئلة متاحة."),button("إعادة تحميل الصفحة","bank-secondary",()=>location.reload())));return;}
    if(view==="solve")solve(focusId);else if(view==="result")result();else if(view==="mistakes")mistakes();else landing();
  }
  async function route(){
    const bank=["#practice","#mistakes"].includes(location.hash);
    root.hidden=!bank;document.body.classList.toggle("bank-open",bank);updateNav();
    if(!bank&&document.documentElement.dataset.bankStandalone==="true"){history.replaceState(null,"","#practice");return route();}
    if(!bank){const id=location.hash.slice(1);if(id)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:"instant",block:"start"}));return;}
    view=location.hash==="#mistakes"?"mistakes":"landing";render();scrollTop();await load();if(!root.hidden){render();focusHeading();}
  }
  document.querySelectorAll(".navigation a").forEach(a=>a.addEventListener("click",()=>{
    if(a.getAttribute("href")===location.hash&&["#practice","#mistakes"].includes(location.hash))route();
  }));
  window.addEventListener("hashchange",route);route();
})();
