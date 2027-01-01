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
  const difficultyNames = {easy:"سهل",medium:"متوسط",hard:"صعب"};
  const arab = n => String(n).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
  const letters = ["أ","ب","ج","د","هـ","و"];
  const storageKey = "aster.bank.private.v1";
  let data = {verified:[],demo:[]}, ready = false, pending = null, loadError = false;
  let mode = "verified", view = "landing", session = null;
  const rejected={verified:[],demo:[]};
  let filters = {query:"",difficulty:"all",kind:"lesson",lesson:"all",idea:"all",limit:"10",folder:"all"};
  let saved = {verified:{mistakes:{},stats:{}},demo:{mistakes:{},stats:{}}};
  try {
    const old = JSON.parse(localStorage.getItem(storageKey)||"null");
    if (old && typeof old === "object") for(const name of ["verified","demo"]) {
      if(old[name] && old[name].mistakes && typeof old[name].mistakes === "object") {
        saved[name].mistakes = Object.fromEntries(Object.entries(old[name].mistakes).filter(([k,v]) => /^[a-z0-9-]+$/.test(k) && typeof v==="string"));
        if(old[name].stats && typeof old[name].stats==="object") saved[name].stats=Object.fromEntries(Object.entries(old[name].stats).filter(([id,v])=>/^[a-z0-9-]+$/.test(id)&&v&&Number.isSafeInteger(v.attempts)&&Number.isSafeInteger(v.correct)&&v.attempts>0&&v.correct>=0&&v.correct<=v.attempts));
      }
    }
  } catch (_) {}
  const persist = () => { try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch(_){} };
  // One meaningful verified answer per local calendar day maintains the streak.
  // Keep dates separately from undated historical statistics: never invent past days.
  const streakKey="aster.streak.local.v1", oneDay=86400000;
  const localDay=(date=new Date())=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/oneDay;
  const dayKey=ordinal=>new Date(ordinal*oneDay).toISOString().slice(0,10);
  const parseDay=key=>{
    if(typeof key!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
    const ms=Date.parse(key+"T00:00:00Z");
    return Number.isFinite(ms)&&dayKey(ms/oneDay)===key?ms/oneDay:null;
  };
  let streakDays=new Set();
  function readStreak(){
    try{
      const stored=JSON.parse(localStorage.getItem(streakKey)||"null");
      if(stored&&stored.version===1&&Array.isArray(stored.days))for(const key of stored.days){
        if(parseDay(key)!==null)streakDays.add(key);
      }
    }catch(_){}
  }
  function recordStreak(){
    readStreak();streakDays.add(dayKey(localDay()));
    try{localStorage.setItem(streakKey,JSON.stringify({version:1,days:[...streakDays].sort()}));}catch(_){}
    renderStreak();
  }
  function renderStreak(){
    const count=document.getElementById("streakCount"),calendar=document.getElementById("streakCalendar");
    if(!count||!calendar)return;
    readStreak();
    const today=localDay(),active=streakDays.has(dayKey(today));
    let cursor=active?today:today-1,run=0;
    while(streakDays.has(dayKey(cursor))){run++;cursor--;}
    count.textContent=arab(run);count.setAttribute("aria-label",arab(run)+" يوم متواصل");
    calendar.replaceChildren();
    calendar.setAttribute("role","list");calendar.setAttribute("aria-label","التدريب خلال آخر سبعة أيام");
    const weekdays=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
    for(let i=6;i>=0;i--){
      const ordinal=today-i,key=dayKey(ordinal),date=new Date(ordinal*oneDay),completed=streakDays.has(key),isToday=i===0;
      const day=document.createElement("div");day.className="streak-day"+(completed?" streak-done":"")+(isToday?" streak-today":"");
      day.setAttribute("role","listitem");
      day.setAttribute("aria-label",weekdays[date.getUTCDay()]+" "+arab(date.getUTCDate())+" "+(completed?"تم التدريب":"لا يوجد تدريب")+(isToday?"، اليوم":""));
      const weekday=document.createElement("span");weekday.className="streak-weekday";weekday.textContent=isToday?"اليوم":weekdays[date.getUTCDay()];
      const number=document.createElement("time");number.dateTime=key;number.textContent=arab(date.getUTCDate());
      const mark=document.createElement("span");mark.className="streak-mark";mark.textContent=completed?"✓":"–";mark.setAttribute("aria-hidden","true");
      day.append(weekday,number,mark);calendar.append(day);
    }
    const status=document.getElementById("streakStatus");
    if(status)status.textContent=active?"تم تسجيل تدريب اليوم.":run?"سؤال اليوم يحافظ على السلسلة.":"ابدأ سلسلتك بالإجابة عن سؤال.";
  }
  const bookmarkKey="aster.bank.bookmarks.v1", folderKey="aster.bank.folders.v1";
  const validQuestionId=id=>typeof id==="string"&&/^[a-z0-9-]+$/.test(id);
  function readLegacyBookmarks(){
    try{
      const raw=JSON.parse(localStorage.getItem(bookmarkKey)||"null");
      if(raw&&raw.version===1&&Array.isArray(raw.ids))return raw.ids.filter(validQuestionId);
    }catch(_){}
    return [];
  }
  function readFolders(){
    try{
      const raw=JSON.parse(localStorage.getItem(folderKey)||"null");
      if(raw?.version===1&&Array.isArray(raw.folders)){
        const seen=new Set(), clean=[];
        for(const f of raw.folders)if(f&&typeof f.id==="string"&&/^(default|f-[a-z0-9-]+)$/.test(f.id)&&!seen.has(f.id)&&typeof f.name==="string"&&f.name.trim()&&f.name.length<=40&&Array.isArray(f.ids)){
          seen.add(f.id);clean.push({id:f.id,name:f.id==="default"?"المحفوظات":f.name,ids:[...new Set(f.ids.filter(validQuestionId))]});
        }
        if(!seen.has("default"))clean.unshift({id:"default",name:"المحفوظات",ids:[]});
        return clean;
      }
    }catch(_){}
    // Lossless migration: legacy bookmarks become the default folder.
    return [{id:"default",name:"المحفوظات",ids:[...new Set(readLegacyBookmarks())]}];
  }
  const unionBookmarks=fs=>new Set(fs.flatMap(f=>f.ids));
  let folders=readFolders(),bookmarks=unionBookmarks(folders),closeFolder=null;
  function saveFolders(next){
    folders=next;bookmarks=unionBookmarks(next);
    try{localStorage.setItem(folderKey,JSON.stringify({version:1,folders}));localStorage.setItem(bookmarkKey,JSON.stringify({version:1,ids:[...bookmarks]}));return true;}catch(_){return false;}
  }
  function folderContains(id){
    const chosen=filters.folder||"all";
    return chosen==="errors"?Object.hasOwn(saved.verified.mistakes,id):chosen==="all"?bookmarks.has(id):!!folders.find(f=>f.id===chosen)?.ids.includes(id);
  }
  function folderName(id){return id==="errors"?"أخطائي":id==="all"?"كل المحفوظات":folders.find(f=>f.id===id)?.name||"المحفوظات";}
  function validateFolderName(name,fs,except){
    const n=name.trim().replace(/\s+/g," ");
    if(!n||n.length>40)return {error:"اكتب اسمًا من حرف واحد إلى ٤٠ حرفًا."};
    if(["أخطائي","كل المحفوظات",...fs.filter(f=>f.id!==except).map(f=>f.name)].some(v=>normalize(v)===normalize(n)))return {error:"يوجد مجلد بهذا الاسم."};
    return {name:n};
  }
  function createFolder(fs,name,ids=[]){
    let id="f-"+Date.now().toString(36);let suffix=0;
    while(fs.some(f=>f.id===id))id="f-"+Date.now().toString(36)+"-"+(++suffix).toString(36);
    const f={id,name,ids};fs.push(f);return f;
  }
  function folderForm(parent,label,value,onSubmit){
    const form=el("form","bank-folder-form"), input=el("input","",null,{type:"text",maxlength:"40",id:"bankFolderName",placeholder:"اسم المجلد"});
    input.value=value||"";
    const msg=el("p","bank-count",null,{role:"status"});
    const submit=el("button","bank-action",label,{type:"submit"});
    form.append(el("label","","اسم المجلد",{for:"bankFolderName"}),input,submit,msg);parent.append(form);
    form.addEventListener("submit",e=>{e.preventDefault();const message=onSubmit(input.value);msg.textContent=message||"";});
    return input;
  }
  function folderDialog(title,trigger,build){
    if(closeFolder)closeFolder();
    const dialog=el("dialog","bank-folder-dialog",null,{"aria-labelledby":"bankFolderTitle"});
    const content=el("div","bank-folder-content");
    dialog.append(add(el("div","bank-scratch-header"),el("h2","",title,{id:"bankFolderTitle"}),button("إغلاق ×","bank-secondary",()=>dialog.close(),false,{"aria-label":"إغلاق المجلدات"})),content);
    root.append(dialog);
    let closed=false;
    function cleanup(restore=true){if(closed)return;closed=true;closeFolder=null;if(dialog.open)dialog.close();dialog.remove();if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});}
    closeFolder=()=>cleanup(false);dialog.addEventListener("close",()=>cleanup());
    build(content,()=>cleanup());
    dialog.showModal();dialog.querySelector("button")?.focus({preventScroll:true});
  }
  function bookmarkButton(q){
    const toggle=button("","bank-secondary bank-bookmark",()=>folderDialog("حفظ في مجلد",toggle,(content)=>{
      const list=el("div","bank-folder-list"),message=el("p","bank-count",null,{role:"status"});
      content.append(el("p","bank-count","اختر مجلدًا لحفظ السؤال أو إزالته منه."),list,message);
      function draw(){
        list.replaceChildren();
        for(const f of folders){
          const marked=f.ids.includes(q.id);
          list.append(button((marked?"✓ ":"")+f.name+" · "+(marked?"إزالة من المجلد":"حفظ هنا"),"bank-secondary bank-folder-row"+(marked?" is-saved":""),()=>{
            const next=readFolders(),entry=next.find(x=>x.id===f.id);if(!entry)return;
            entry.ids=entry.ids.includes(q.id)?entry.ids.filter(id=>id!==q.id):[...entry.ids,q.id];
            const ok=saveFolders(next);sync();draw();
            list.querySelector('[data-folder-id="'+f.id+'"]')?.focus({preventScroll:true});
            message.textContent=ok?"تم تحديث المجلد.":"تعذر الحفظ الدائم في هذا المتصفح.";
          },false,{"aria-pressed":marked,"data-folder-id":f.id}));
        }
        list.append(el("div","bank-folder-auto","أخطائي • تُحفظ الأخطاء تلقائيًا"));
      }
      draw();
      folderForm(content,"إنشاء وحفظ","",value=>{
        const next=readFolders(),result=validateFolderName(value,next);if(result.error)return result.error;
        createFolder(next,result.name,[q.id]);const ok=saveFolders(next);sync();draw();
        content.querySelector("input").value="";
        return ok?"تم إنشاء المجلد وحفظ السؤال.":"تعذر الحفظ الدائم في هذا المتصفح.";
      });
    }),false,{id:"bankBookmark","aria-haspopup":"dialog"});
    function sync(){
      const marked=bookmarks.has(q.id);
      toggle.textContent=marked?"✓ محفوظ في مجلد":"احفظ السؤال";
      toggle.setAttribute("aria-label",marked?"إدارة مجلدات السؤال":"احفظ السؤال في مجلد");
      toggle.setAttribute("aria-pressed",String(marked));
      toggle.classList.toggle("is-saved",marked);
    }
    sync();return toggle;
  }
  const normalize = s => String(s).normalize("NFKC").replace(/[\u064B-\u065F\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").trim().toLowerCase();
  const GEOM_ROLES=new Set(["outline","mark","guide","shade","label"]);
  const GEOM_FIELDS={line:["x1","y1","x2","y2"],polygon:["points"],circle:["cx","cy","r"],rect:["x","y","width","height"],arc:["cx","cy","r","start","end"],sector:["cx","cy","r","start","end"],text:["x","y","text"]};
  const finite=(v,low,high)=>typeof v==="number"&&Number.isFinite(v)&&v>=low&&v<=high;
  const inX=v=>finite(v,0,300), inY=v=>finite(v,0,180);
  const radius=v=>finite(v,0.01,300);
  const positive=n=>typeof n==="number"&&Number.isFinite(n)&&n>0;
  const primitiveKind=p=>p.kind??p.type;
  const mod360=x=>((x%360)+360)%360;
  const sweep=(start,end)=>Math.abs(end-start)===360?360:mod360(end-start);
  const pointAt=(p,a)=>[p.cx+p.r*Math.cos(a*Math.PI/180),p.cy-p.r*Math.sin(a*Math.PI/180)];
  function arcFits(p){
    if(!finite(p.start,-720,720)||!finite(p.end,-720,720)||Math.abs(p.end-p.start)>360||p.start===p.end)return false;
    const delta=sweep(p.start,p.end);
    const angles=[p.start,p.start+delta,...[0,90,180,270].filter(a=>mod360(a-p.start)<=delta)];
    return angles.every(a=>{const [x,y]=pointAt(p,a);return x>=-0.0001&&x<=300.0001&&y>=-0.0001&&y<=180.0001;});
  }
  function validPrimitive(p){
    if(!p||typeof p!=="object"||Array.isArray(p)||!GEOM_ROLES.has(p.role))return false;
    if(p.kind!==undefined&&p.type!==undefined&&p.kind!==p.type)return false;
    const kind=primitiveKind(p);
    if(!Object.hasOwn(GEOM_FIELDS,kind))return false;
    const allowed=new Set(["kind","type","role",...GEOM_FIELDS[kind],...(kind==="text"?["anchor"]:[])]);
    if(Object.keys(p).some(k=>!allowed.has(k)))return false;
    switch(kind){
      case "line":return inX(p.x1)&&inY(p.y1)&&inX(p.x2)&&inY(p.y2)&&(p.x1!==p.x2||p.y1!==p.y2);
      case "polygon":return Array.isArray(p.points)&&p.points.length>=3&&p.points.length<=30&&p.points.every(q=>Array.isArray(q)&&q.length===2&&inX(q[0])&&inY(q[1]))&&Math.abs(p.points.reduce((a,q,i)=>{const next=p.points[(i+1)%p.points.length];return a+q[0]*next[1]-next[0]*q[1];},0))>.001;
      case "circle":return inX(p.cx)&&inY(p.cy)&&radius(p.r)&&p.cx-p.r>=0&&p.cx+p.r<=300&&p.cy-p.r>=0&&p.cy+p.r<=180;
      case "rect":return inX(p.x)&&inY(p.y)&&finite(p.width,.01,300)&&finite(p.height,.01,180)&&p.x+p.width<=300&&p.y+p.height<=180;
      case "arc":case "sector":return inX(p.cx)&&inY(p.cy)&&radius(p.r)&&arcFits(p);
      case "text":return inX(p.x)&&inY(p.y)&&typeof p.text==="string"&&p.text.trim().length>0&&p.text.length<=70&&(p.anchor===undefined||["start","middle","end"].includes(p.anchor));
      default:return false;
    }
  }
  function validGeometry(d){
    if(!d||typeof d!=="object"||Array.isArray(d)||Object.keys(d).some(k=>!["type","viewBox","primitives"].includes(k)))return false;
    const box=d.viewBox;
    if(box!==undefined&&box!=="0 0 300 180"&&!(Array.isArray(box)&&box.length===4&&box.every((v,i)=>v===[0,0,300,180][i])))return false;
    return Array.isArray(d.primitives)&&d.primitives.length>=1&&d.primitives.length<=60&&d.primitives.every(validPrimitive);
  }
  function checkedData(raw,expected) {
    if(!raw || raw.schemaVersion!==1 || raw.dataset!==expected || !Array.isArray(raw.questions)) throw Error("Invalid dataset");
    const ids = new Set(), valid = [];
    rejected[expected]=[];
    for(const [index,q] of raw.questions.entries()) {
      try {
      if(!q||typeof q.id!=="string"||! /^[a-z0-9-]+$/.test(q.id)||ids.has(q.id)||!lessonNames.has(q.lessonId)||!Object.hasOwn(difficultyNames,q.difficulty)) throw Error("Invalid question identity");
      if(typeof q.prompt!=="string"||!q.prompt.trim()||typeof q.topic!=="string"||!q.topic.trim()||typeof q.explanation!=="string"||!q.explanation.trim()) throw Error("Missing question text");
      if(!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>6||q.choices.some(c=>!c||typeof c.id!=="string"||typeof c.text!=="string"||!c.text.trim())||new Set(q.choices.map(c=>c.id)).size!==q.choices.length||!q.choices.some(c=>c.id===q.correctChoiceId)) throw Error("Invalid choices");
      if(!q.source||typeof q.source.label!=="string"||!q.source.label.trim()||typeof q.source.kind!=="string"||(expected==="demo" ? q.source.kind!=="original-demo" : !["original-reviewed","licensed","public-domain","user-provided"].includes(q.source.kind))) throw Error("Invalid source metadata");
      if(q.ideaId!==undefined&&(typeof q.ideaId!=="string"||! /^[a-z0-9-]{1,100}$/.test(q.ideaId)))throw Error("Invalid idea ID");
      if(q.lawKey!==undefined&&(typeof q.lawKey!=="string"||!q.lawKey.trim()||q.lawKey.length>120))throw Error("Invalid law key");
      if(q.lawAnchor!==undefined&&(typeof q.lawAnchor!=="string"||!lessonNames.has(q.lawAnchor.split("-law-")[0])||! /^[A-Za-z]+Lesson-law-[1-9][0-9]{0,3}$/.test(q.lawAnchor)))throw Error("Invalid law anchor");
      if(q.diagram) {
        const d=q.diagram;
        if(!((d.type==="rightTriangle"&&positive(d.vertical)&&positive(d.horizontal)&&typeof d.hypotenuseLabel==="string"&&Object.keys(d).every(k=>["type","vertical","horizontal","hypotenuseLabel"].includes(k)))||(d.type==="radiusCircle"&&positive(d.radius)&&Object.keys(d).every(k=>["type","radius"].includes(k)))||(d.type==="geometry"&&validGeometry(d))))throw Error("Invalid diagram "+q.id);
      }
      ids.add(q.id);valid.push(q);
      } catch(err){rejected[expected].push({index,id:typeof q?.id==="string"?q.id:"",reason:String(err?.message||"Invalid item")});}
    }
    if(rejected[expected].length)console.warn("ASTER bank: rejected "+rejected[expected].length+" invalid "+expected+" item(s)",rejected[expected]);
    return valid;
  }
  async function load() {
    if(ready) return;
    if(pending)return pending;
    pending = (async()=>{
      try {
        for(const [file,kind] of [["bank-data.json","verified"],["bank-demo.json","demo"]]){
          try{
          const embedded=document.getElementById("bank-data-"+kind);
          if(embedded){data[kind]=checkedData(JSON.parse(embedded.textContent),kind);continue;}
          const res=await fetch(file+"?v=20270101r9",{cache:"no-store"});
          if(!res.ok)throw Error("Dataset unavailable");
          data[kind]=checkedData(await res.json(),kind);
          }catch(err){data[kind]=[];rejected[kind].push({index:-1,id:"",reason:String(err?.message||"Dataset unavailable")});if(kind==="verified")loadError=true;console.warn("ASTER bank: "+kind+" dataset unavailable",err);}
        }
        ready=true;diagRead();restoreTimedSession();
      } catch(_) { loadError=true; data={verified:[],demo:[]}; ready=true; }
    })();
    return pending;
  }
  const el = (tag,cls,content,attrs={})=>{
    const n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;
    for(const [key,value] of Object.entries(attrs)) n.setAttribute(key,String(value));
    return n;
  };
  // Render mathematical fragments as native MathML nodes, not user-supplied HTML.
  // Arabic-Indic digits stay visible; fractions, roots and powers retain their structure.
  function mathText(tag,cls,content,attrs={}){
    const node=el(tag,cls,null,attrs), text=String(content);
    const ns="http://www.w3.org/1998/Math/MathML", m=(name,value)=>{const e=document.createElementNS(ns,name);if(value!==undefined)e.textContent=value;return e;};
    const math=(inner)=>{const e=m("math");e.setAttribute("dir","ltr");e.setAttribute("class","bank-math");e.append(inner);return e;};
    const row=(expr)=>{
      const e=m("mrow");
      const re=/([٠-٩]+)(?:\^([٠-٩]+)|([²³]))?|[^٠-٩]+/gu;
      for(const match of expr.matchAll(re)){
        if(match[1]){if(match[2]||match[3]){const pow=m("msup");pow.append(m("mn",match[1]),m("mn",match[2]||(match[3]==="²"?"٢":"٣")));e.append(pow);}else e.append(m("mn",match[1]));}else if(match[0].trim())e.append(m("mo",match[0].trim()));
      }
      return e;
    };
    const re=/([٠-٩]+)?√(?:\(([^()]+)\)|([٠-٩]+))|([−-]?[٠-٩]+)\s*[/⁄]\s*([−-]?[٠-٩]+)|([٠-٩]+|[سصع]|نق|سم|م)(?:\^([٠-٩]+)|([²³]))|\(\s*([−-]?(?:[٠-٩]+(?:[٫/][٠-٩]+)?|[كسص]))\s*،\s*([−-]?(?:[٠-٩]+(?:[٫/][٠-٩]+)?|[كسص]))\s*\)/gu;
    let pos=0;
    for(const x of text.matchAll(re)){
      node.append(document.createTextNode(text.slice(pos,x.index)));
      if(x[9]&&x[10]){
        const tuple=m("mrow");tuple.append(m("mo","("));for(const [i,part] of [x[9],x[10]].entries()){if(i)tuple.append(m("mo","،"));if(part.includes("/")){const frac=m("mfrac"),parts=part.split("/");frac.append(m("mn",parts[0]),m("mn",parts[1]));tuple.append(frac);}else tuple.append(m(/^[−-]?[٠-٩]/.test(part)?"mn":"mi",part));}tuple.append(m("mo",")"));node.append(math(tuple));
      }else if(x[2]||x[3]){
        const r=m("mrow"), sqrt=m("msqrt"); if(x[1])r.append(m("mn",x[1]));sqrt.append(row(x[2]||x[3]));r.append(sqrt);node.append(math(r));
      }else if(x[4]&&x[5]){
        const f=m("mfrac");f.setAttribute("displaystyle","true");f.append(m("mn",x[4]),m("mn",x[5]));node.append(math(f));
      }else{
        const exponent=x[7]||(x[8]==="²"?"٢":"٣");
        if(x[6]==="سم"||x[6]==="م"){node.append(document.createTextNode(x[6]),el("sup","bank-unit-power",exponent));}
        else{const e=m("msup");e.append(m(/^[٠-٩]+$/.test(x[6])?"mn":"mi",x[6]),m("mn",exponent));node.append(math(e));}
      }
      pos=x.index+x[0].length;
    }
    node.append(document.createTextNode(text.slice(pos)));return node;
  }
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
    mode=next;session=null;persistTimed();filters={query:"",difficulty:"all",kind:"lesson",lesson:"all",idea:"all",limit:"10",folder:"all"};transition(location.hash==="#mistakes"?"mistakes":"landing");
  }
  function crumb(){
    return add(el("div","bank-crumb"),document.documentElement.dataset.bankStandalone==="true"?button("بنك الأسئلة","bank-heading-link",()=>transition("landing")):link("الرئيسية","#home"),el("span","","‹"),button("التدريب","bank-heading-link",()=>{if(location.hash!=="#practice")location.hash="practice";else transition("landing");}),el("span","sample-tag",mode==="demo"?"معاينة تجريبية • أسئلة أصلية محدودة":data.verified.length?"تدريب هندسي":"بنك الأسئلة • قيد الإعداد"));
  }
  function hero(title,description,kicker,action){
    const text=add(el("div",""),el("span","bank-kicker",kicker),heading(title),el("p","",description));
    const h=add(el("div","bank-hero"),text);if(action)h.append(action);return h;
  }
  const ideaKey=q=>q.ideaId||"topic:"+normalize(q.topic);
  const groupedIdeaId=q=>q.lessonId+"::"+ideaKey(q);
  function matching({ignoreIdea=false,ignoreLesson=false,ignoreKind=false}={}){
    const query=normalize(filters.query);
    const errors=saved[mode].mistakes;
    return currentQuestions().filter(q=>(filters.difficulty==="all"||q.difficulty===filters.difficulty)&&
      (ignoreLesson||filters.lesson==="all"||q.lessonId===filters.lesson)&&
      (ignoreIdea||filters.idea==="all"||filters.idea.includes(ideaKey(q)))&&
      (!query||normalize(lessonNames.get(q.lessonId)).includes(query)||normalize(q.topic).includes(query)||normalize(q.prompt).includes(query))&&
      (ignoreKind||filters.kind!=="mistakes"||Object.hasOwn(errors,q.id))&&
      (ignoreKind||filters.kind!=="saved"||folderContains(q.id)));
  }
  function groupByIdea(qs){
    const groups=new Map();
    qs.forEach(q=>{const key=groupedIdeaId(q);if(!groups.has(key))groups.set(key,{key,lessonId:q.lessonId,idea:ideaKey(q),title:q.topic,questions:[]});groups.get(key).questions.push(q);});
    return [...groups.values()];
  }
  function localStats(qs){
    return qs.reduce((t,q)=>{const v=saved[mode].stats[q.id];if(v){t.attempts+=v.attempts;t.correct+=v.correct;}return t;},{attempts:0,correct:0});
  }
  function accuracy(qs){const t=localStats(qs);return t.attempts?arab(Math.round(100*t.correct/t.attempts))+"٪":"—";}
  // Round-robin across ideas up to the explicitly chosen question count.
  function mixedSet(qs,requested){
    const limit=numericCount(requested);if(limit===null||limit>qs.length)return [];
    const byLesson=new Map(),out=[];
    for(const group of groupByIdea(qs)){
      if(!byLesson.has(group.lessonId))byLesson.set(group.lessonId,{groups:[],cursor:0});
      byLesson.get(group.lessonId).groups.push(group.questions.slice());
    }
    const lessons=[...byLesson.values()];
    while(out.length<limit&&lessons.some(l=>l.groups.some(g=>g.length))){
      for(const l of lessons){
        if(out.length>=limit)break;
        for(let i=0;i<l.groups.length;i++){
          const pos=(l.cursor+i)%l.groups.length,g=l.groups[pos];
          if(g.length){out.push(g.shift());l.cursor=(pos+1)%l.groups.length;break;}
        }
      }
    }
    return out;
  }
  // Numeric count is always explicit and validated against the eligible pool.
  // Accept Arabic-Indic, Eastern Arabic and Western numerals from mobile keyboards.
  const numericCount=value=>{
    const raw=String(value).trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
    if(!/^\d+$/.test(raw))return null;
    const n=Number(raw);return Number.isSafeInteger(n)&&n>=1?n:null;
  };
  const countDefault=n=>Math.min(n,numericCount(filters.limit)||10);
  function countPicker(qs,title,{id="bankLimit",startId="bankStartCount",label="ابدأ التدريب",min=1,timedDefault=false}={}){
    const max=qs.length,field=el("div","bank-count-field"),input=el("input","bank-count-input",null,{id,type:"text",inputmode:"numeric",autocomplete:"off",pattern:"[0-9٠-٩۰-۹]+","aria-describedby":id+"Hint",maxlength:"8"});
    input.value=max?arab(Math.min(max,Math.max(min,countDefault(max)))):"";
    input.disabled=!max;
    const hint=el("p","bank-count",null,{id:id+"Hint","aria-live":"polite"});
    const timeOptions=el("fieldset","bank-time-options"),timedChoice=el("input","",null,{type:"radio",name:id+"Timing",id:id+"Timed",value:"timed"}),untimedChoice=el("input","",null,{type:"radio",name:id+"Timing",id:id+"Untimed",value:"untimed"});
    untimedChoice.checked=!timedDefault;timedChoice.checked=timedDefault;
    timeOptions.append(el("legend","","وقت التدريب"),add(el("div","bank-time-choices"),add(el("label","bank-time-choice"),untimedChoice,el("span","","بدون وقت")),add(el("label","bank-time-choice"),timedChoice,el("span","","بوقت • ٦٠ ثانية لكل سؤال"))));
    const launch=button(label,"bank-action",()=>{const n=numericCount(input.value);if(n!==null&&n>=min&&n<=max){filters.limit=String(n);start(qs,title,{count:n,timed:timedChoice.checked});}},true,{id:startId});
    function sync(){
      const n=numericCount(input.value),valid=max>0&&n!==null&&n>=min&&n<=max;
      launch.disabled=!valid;launch.textContent=label+(valid?" • "+arab(n):"");
      input.setAttribute("aria-invalid",String(!valid&&max>0));
      hint.textContent=!max?"لا توجد أسئلة متاحة وفق هذه الخيارات.":valid?"الأسئلة المتاحة: "+arab(max):"اختر عددًا صحيحًا من "+arab(min)+" إلى "+arab(max)+".";
      hint.classList.toggle("bank-count-invalid",!valid&&max>0);
    }
    input.addEventListener("input",sync);
    input.addEventListener("change",()=>{const n=numericCount(input.value);if(n!==null&&n>=min&&n<=max){input.value=arab(n);filters.limit=String(n);}sync();});
    input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();launch.click();}});
    field.append(el("label","","عدد الأسئلة",{for:id}),input,hint);
    const presets=el("div","bank-count-presets",null,{role:"group","aria-label":"اختيار سريع لعدد الأسئلة"});
    [...new Set([5,10,20,40].filter(n=>n>=min&&n<=max).concat(min>1&&min<=max?[min]:[],max<=40&&max>=min?[max]:[]))].forEach(n=>presets.append(button(arab(n),"bank-secondary bank-count-preset",()=>{input.value=arab(n);filters.limit=String(n);sync();input.focus();})));
    if(presets.childElementCount)field.append(presets);
    field.append(timeOptions);
    sync();return add(el("div","bank-idea-actions bank-count-picker"),field,launch);
  }
  let countSetup=null;
  function chooseCount(qs,title){
    if(!qs.length)return;
    countSetup={qs,title,from:view};
    transition("count-setup");
  }
  function countSetupView(){
    if(!countSetup?.qs.length){view="landing";landing();return;}
    const {qs,title,from}=countSetup;
    root.append(hero(title,"اختر عدد الأسئلة التي تريد حلّها في هذه المحاولة.","ASTER • PRACTICE",button("رجوع","bank-secondary",()=>{countSetup=null;transition(from);})));
    root.append(add(el("section","bank-panel"),countPicker(qs,title,{id:"bankSetupCount",startId:"bankSetupStart"})));
  }

  function lawLink(q,text="راجع القانون"){
    const lesson=document.getElementById(q.lessonId);
    const specific=[q.lawAnchor,q.lawKey].find(key=>typeof key==="string"&&lessonNames.has(key.split("-law-")[0])&&document.getElementById(key.split("-law-")[0])?.contains(document.getElementById(key)));
    return link(specific?text:"راجع الدرس","#"+(specific||q.lessonId),"bank-secondary bank-law-link");
  }
  function demoBanner() {
    if(mode==="verified"&&data.verified.length)return null;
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
    bar.append(makeSelect("نوع التدريب",[["lesson","حسب الدرس"],["mixed","اختبار مختلط"],["mistakes","مراجعة الأخطاء"],...(mode==="verified"?[["saved","المجلدات"]]:[])],filters.kind,v=>{filters.kind=v;filters.lesson="all";filters.idea="all";filters.folder="all";drawLessonGrid();},"bankKind"));
    return bar;
  }
  function chooseLesson(id){
    filters.lesson=id;filters.idea="all";filters.kind="lesson";root.querySelector("#bankKind").value="lesson";drawLessonGrid();
    requestAnimationFrame(()=>root.querySelector("#bankIdeaHeading")?.focus({preventScroll:true}));
  }
  function drawLessonGrid({timedDefault=false}={}){
    const host=root.querySelector("#bankLessonGrid"),sub=root.querySelector("#bankMatches"),ideaHost=root.querySelector("#bankIdeas");if(!host||!sub||!ideaHost)return;
    host.replaceChildren();ideaHost.replaceChildren();ideaHost.hidden=true;
    const match=matching(),search=normalize(filters.query),mixed=root.querySelector("#bankMixed");
    sub.textContent=match.length?(mode==="demo"?"الأسئلة التجريبية المطابقة: ":"الأسئلة المطابقة: ")+arab(match.length):"لا توجد أسئلة متاحة بهذه الخيارات";
    if(mixed)mixed.disabled=!matching({ignoreLesson:true,ignoreIdea:true,ignoreKind:true}).length;
    if(filters.kind==="mixed"){
      ideaHost.hidden=false;
      const summary=add(el("div","bank-panel bank-idea-panel"),el("h3","","اختبار مختلط حسب الخيارات"),el("p","bank-count","توزيع الأسئلة بين الأفكار المختلفة."));
      summary.append(countPicker(match,"اختبار مختلط",{label:"ابدأ الاختبار"}));
      ideaHost.append(summary);return;
    }
    if(filters.kind==="saved"){
      ideaHost.hidden=false;
      const pool=matching({ignoreLesson:true}),panel=add(el("div","bank-panel bank-idea-panel"),el("h3","","المجلدات"),el("p","bank-count","محفوظاتك وأخطاؤك في هذا المتصفح."));
      const counts=id=>id==="all"?bookmarks.size:id==="errors"?Object.keys(saved.verified.mistakes).length:folders.find(f=>f.id===id)?.ids.length||0;
      const names=[["all","كل المحفوظات"],...folders.map(f=>[f.id,f.name]),["errors","أخطائي"]];
      panel.append(makeSelect("المجلد",names.map(([id,name])=>[id,name+" ("+arab(counts(id))+")"]),filters.folder||"all",v=>{filters.folder=v;filters.lesson="all";drawLessonGrid();requestAnimationFrame(()=>document.getElementById("bankFolderSelect")?.focus({preventScroll:true}));},"bankFolderSelect"));
      const actions=el("div","bank-folder-actions");
      const manage=(title,edit)=>folderDialog(title,document.activeElement,(content,done)=>{
        folderForm(content,edit?"حفظ الاسم":"إنشاء المجلد",edit?.name||"",value=>{
          const next=readFolders(),result=validateFolderName(value,next,edit?.id);if(result.error)return result.error;
          const target=edit?next.find(f=>f.id===edit.id):createFolder(next,result.name);
          if(!target)return "لم يعد المجلد متاحًا.";
          target.name=result.name;
          if(!saveFolders(next))return "تعذر الحفظ الدائم في هذا المتصفح.";
          filters.folder=target.id;filters.lesson="all";done();drawLessonGrid();requestAnimationFrame(()=>document.getElementById("bankFolderSelect")?.focus({preventScroll:true}));
        });
      });
      actions.append(button("+ مجلد جديد","bank-secondary",()=>manage("إنشاء مجلد")));
      const selectedFolder=folders.find(f=>f.id===filters.folder&&f.id!=="default");
      if(selectedFolder)actions.append(button("تعديل الاسم","bank-secondary",()=>manage("تعديل اسم المجلد",selectedFolder)));
      panel.append(actions);
      if(filters.folder==="errors")panel.append(el("p","bank-count","تُضاف الإجابات الخاطئة تلقائيًا وتُزال عند تصحيحها."));
      const lessons=LESSONS.filter(([id])=>pool.some(q=>q.lessonId===id));
      panel.append(makeSelect("الدرس",[["all","كل الدروس"],...LESSONS.filter(([id])=>lessons.some(x=>x[0]===id)||id===filters.lesson).map(([id,name])=>[id,name+" ("+arab(pool.filter(q=>q.lessonId===id).length)+")"])],filters.lesson,v=>{filters.lesson=v;drawLessonGrid();requestAnimationFrame(()=>document.getElementById("bankSavedLesson")?.focus({preventScroll:true}));},"bankSavedLesson"));
      if(!pool.length)panel.append(el("p","bank-count",counts(filters.folder||"all")?"لا توجد أسئلة في هذا المجلد تطابق البحث والصعوبة.":"لا توجد أسئلة في هذا المجلد بعد."));
      const title=folderName(filters.folder||"all");
      panel.append(countPicker(match,filters.lesson==="all"?title:title+" • "+lessonNames.get(filters.lesson),{startId:"bankStartSaved"}));
      ideaHost.append(panel);return;
    }
    if(filters.kind==="mistakes"){
      ideaHost.hidden=false;const groups=groupByIdea(match);
      const panel=add(el("div","bank-panel bank-idea-panel"),el("h3","","مراجعة الأخطاء حسب الفكرة"),el("p","bank-count","الأسئلة الخاطئة فقط، وفق البحث والصعوبة."));
      if(!groups.length)panel.append(el("p","bank-count","لا توجد أخطاء مطابقة للخيارات الحالية."));
      else{
        const chips=el("div","bank-idea-chips");
        for(const g of groups)chips.append(button(lessonNames.get(g.lessonId)+" • "+g.title+" ("+arab(g.questions.length)+")","bank-idea-chip",()=>chooseCount(g.questions,"مراجعة "+g.title)));
        panel.append(chips,countPicker(match,"مراجعة الأخطاء",{label:"مراجعة الأخطاء المطابقة"}));
      }
      ideaHost.append(panel);return;
    }
    if(filters.lesson!=="all"){
      ideaHost.hidden=false;
      const qs=matching({ignoreIdea:true}),groups=groupByIdea(qs);
      const selected=groups.filter(g=>filters.idea!=="all"&&filters.idea.includes(g.idea));
      const panel=el("div","bank-panel bank-idea-panel");
      const info=add(el("div",""),el("h3","",lessonNames.get(filters.lesson),{id:"bankIdeaHeading",tabindex:"-1"}),el("p","bank-count","يمكن اختيار فكرة واحدة أو أكثر، أو التدريب على كل أفكار الدرس."));
      panel.append(add(el("div","bank-idea-head"),info,button("كل الدروس","bank-secondary",()=>{filters.lesson="all";filters.idea="all";drawLessonGrid();})));
      const chips=el("div","bank-idea-chips bank-multi-chips",null,{role:"group","aria-label":"اختيار أفكار الدرس"});
      const chip=(id,title,n)=>{
        const active=id==="all"?filters.idea==="all":filters.idea!=="all"&&filters.idea.includes(id);
        return button((active?"✓ ":"")+title+" ("+arab(n)+")","bank-idea-chip"+(active?" active":""),()=>{
          const timed=root.querySelector("#bankLimitTimed")?.checked===true;
          if(id==="all")filters.idea="all";
          else if(filters.idea==="all")filters.idea=[id];
          else filters.idea=filters.idea.includes(id)?filters.idea.filter(i=>i!==id):[...filters.idea,id];
          drawLessonGrid({timedDefault:timed});
          requestAnimationFrame(()=>[...root.querySelectorAll(".bank-multi-chips .bank-idea-chip")].find(c=>c.dataset.idea===id)?.focus({preventScroll:true}));
        },!n,{"aria-pressed":active,"data-idea":id});
      };
      chips.append(chip("all","كل الأفكار",qs.length));for(const g of groups)chips.append(chip(g.idea,g.title,g.questions.length));panel.append(chips);
      const chosen=matching(),title=filters.idea==="all"?lessonNames.get(filters.lesson):selected.length===1?lessonNames.get(filters.lesson)+" • "+selected[0].title:lessonNames.get(filters.lesson)+" • أفكار مختارة ("+arab(selected.length)+")";
      const message=filters.idea==="all"?"كل الأفكار • "+arab(groups.length)+" أفكار":selected.length?"الأفكار المحددة: "+arab(selected.length)+" • الأسئلة المتاحة: "+arab(chosen.length)+(selected.length>1?" • الحد الأدنى لعدد الأسئلة: "+arab(selected.length):""):"اختر فكرة واحدة على الأقل أو كل الأفكار.";
      panel.append(el("p","bank-count bank-selected-count",message,{role:"status","aria-live":"polite"}));
      panel.append(countPicker(chosen,title,{startId:"bankStartIdea",min:Math.max(1,selected.length),timedDefault}));
      ideaHost.append(panel);return;
    }
    const selected=LESSONS.filter(([id,name])=>!search||normalize(name).includes(search)||match.some(q=>q.lessonId===id));
    for(const [id,name,glyph] of selected){
      const qs=match.filter(q=>q.lessonId===id),count=groupByIdea(qs).length;
      const tile=add(el("article","bank-panel bank-tile"),el("div","glyph",glyph,{"aria-hidden":"true"}),el("h3","",name),el("p","",qs.length?"الأسئلة: "+arab(qs.length)+" • الأفكار: "+arab(count):"لا توجد أسئلة متاحة"));
      tile.append(button(qs.length?"اختيار الأفكار ←":"غير متاح","tile-link",()=>chooseLesson(id),!qs.length,{"aria-label":qs.length?"اختيار أفكار "+name:"لا توجد أسئلة متاحة في "+name}));host.append(tile);
    }
    if(!selected.length)host.append(add(el("div","bank-panel"),el("p","","لم نجد درسًا مطابقًا للبحث."),button("مسح البحث","bank-secondary",()=>{filters.query="";root.querySelector("#bankSearch").value="";drawLessonGrid();})));
  }
  function landing(){
    const mixed=button("✦ اختبار مختلط","bank-action",()=>{filters.kind="mixed";filters.lesson="all";filters.idea="all";root.querySelector("#bankKind").value="mixed";drawLessonGrid();},false,{id:"bankMixed"});
    root.append(hero("بنك الأسئلة الهندسية","التدريب حسب الدرس والفكرة ومستوى الصعوبة، أو من خلال اختبار مختلط.","ASTER • QUESTION BANK",mixed));
    const banner=demoBanner();if(banner)root.append(banner);
    diagnosticLanding();
    if(session&&session.mode===mode&&!session.finished){
      root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","تدريب غير مكتمل"),el("p","",session.title+" • "+arab(checkedCount())+" من "+arab(session.ids.length)+" تمت الإجابة")),button("متابعة التدريب","bank-action",()=>transition("solve"))));
    }
    root.append(filterBar(),add(el("div","bank-row"),el("h2","","التدريب حسب الدرس"),el("span","bank-row-sub","",{"id":"bankMatches",role:"status"})),el("div","bank-ideas",null,{id:"bankIdeas",hidden:""}),el("div","bank-grid",null,{id:"bankLessonGrid"}));
    drawLessonGrid();
    root.append(el("p","bank-tip","يُحفظ سجل الأخطاء وإحصاءات المحاولات في هذا المتصفح فقط. لا توجد حسابات أو رسوم."));
  }
  // The opt-in timer uses an absolute deadline for the displayed question;
  // moving to another question preserves unused time instead of resetting it.
  // Reloading the same browser tab restores a timed attempt and its deadline.
  const timedSessionKey="aster.bank.timed-session.v1",questionMillis=60000;
  let timerTick=null;
  function stopTimer(){if(timerTick!==null){clearInterval(timerTick);timerTick=null;}}
  function persistTimed(){
    try{
      if(session?.timed&&session.mode==="verified")sessionStorage.setItem(timedSessionKey,JSON.stringify({version:1,session}));
      else sessionStorage.removeItem(timedSessionKey);
    }catch(_){}
  }
  function restoreTimedSession(){
    if(session||loadError)return;
    try{
      const raw=JSON.parse(sessionStorage.getItem(timedSessionKey)||"null");
      if(raw?.version!==1)return;
      const known=new Map(data.verified.map(q=>[q.id,q]));
      function clean(x,depth=0){
        if(!x||depth>6||x.mode!=="verified"||x.timed!==true||!Array.isArray(x.ids)||!x.ids.length||x.ids.length>known.size||x.ids.length!==new Set(x.ids).size||!x.ids.every(id=>known.has(id))||!Number.isInteger(x.index)||x.index<0||x.index>=x.ids.length||typeof x.title!=="string")return null;
        const copy={mode:"verified",timed:true,ids:x.ids,title:x.title,index:x.index,finished:x.finished===true,answers:{},selected:{},remaining:{},expired:{},deadline:null,clockId:null,previous:null};
        for(const id of x.ids){
          const choices=known.get(id).choices.map(c=>c.id);
          if(choices.includes(x.answers?.[id]))copy.answers[id]=x.answers[id];
          if(choices.includes(x.selected?.[id]))copy.selected[id]=x.selected[id];
          if(Number.isFinite(x.remaining?.[id]))copy.remaining[id]=Math.min(questionMillis,Math.max(0,x.remaining[id]));
          if(x.expired?.[id]===true)copy.expired[id]=true;
        }
        if(!copy.finished&&x.clockId===x.ids[x.index]&&Number.isFinite(x.deadline)&&x.deadline<=Date.now()+questionMillis+1000){copy.clockId=x.clockId;copy.deadline=x.deadline;}
        if(x.previous)copy.previous=clean(x.previous,depth+1);
        return copy;
      }
      const restored=clean(raw.session);
      if(restored){session=restored;mode="verified";}else sessionStorage.removeItem(timedSessionKey);
    }catch(_){}
  }
  function submitAnswer(q,choice,deferSave=false){
    if(!session||Object.hasOwn(session.answers,q.id)||!q.choices.some(c=>c.id===choice))return false;
    session.answers[q.id]=choice;
    const stat=saved[mode].stats[q.id]||{attempts:0,correct:0};stat.attempts++;if(choice===q.correctChoiceId)stat.correct++;saved[mode].stats[q.id]=stat;
    if(choice!==q.correctChoiceId)saved[mode].mistakes[q.id]=choice;else delete saved[mode].mistakes[q.id];
    if(!deferSave){persist();if(mode==="verified")recordStreak();persistTimed();}
    return true;
  }
  function settleExpired(q){
    if(!session?.timed||session.clockId!==q.id||session.deadline===null||Date.now()<session.deadline||Object.hasOwn(session.answers,q.id)||session.expired[q.id])return false;
    session.expired[q.id]=true;session.remaining[q.id]=0;session.clockId=null;session.deadline=null;
    const choice=session.selected[q.id];if(choice)submitAnswer(q,choice);
    persistTimed();return true;
  }
  function pauseCurrentTimer(){
    if(!session?.timed||!session.clockId)return;
    const q=findQuestion(session.clockId);
    if(q)settleExpired(q);
    if(session.clockId){session.remaining[session.clockId]=Math.max(0,Math.min(questionMillis,session.deadline-Date.now()));session.clockId=null;session.deadline=null;}
    persistTimed();
  }
  function ensureTimer(q){
    if(!session?.timed||Object.hasOwn(session.answers,q.id)||session.expired[q.id])return;
    if(session.clockId!==q.id){
      pauseCurrentTimer();
      session.clockId=q.id;session.deadline=Date.now()+(session.remaining[q.id]??questionMillis);
      persistTimed();
    }
    settleExpired(q);
  }
  function timerBadge(q,owner){
    const ended=owner.expired[q.id]===true;
    if(Object.hasOwn(owner.answers,q.id)&&!ended)return null;
    const value=el("b","bank-time-value",null,{dir:"ltr",role:"timer","aria-live":"off","aria-label":"الوقت المتبقي"});
    const box=add(el("div","bank-clock bank-question-timer"),el("span","","الوقت المتبقي"),value);
    function draw(checkExpiry=true){
      if(session!==owner||view!=="solve"||root.hidden||session.ids[session.index]!==q.id){stopTimer();return;}
      const seconds=owner.expired[q.id]?0:Math.max(0,Math.min(60,Math.ceil((owner.deadline-Date.now())/1000)));
      value.textContent=arab(String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"));
      box.classList.toggle("bank-time-low",seconds<=10);
      if(checkExpiry&&!owner.expired[q.id]&&settleExpired(q)){stopTimer();render("bankTimeExpired");}
    }
    draw(false);
    if(!ended)timerTick=setInterval(draw,200);
    return box;
  }
  function start(qs,title,opts={}){
    const bounded=opts.single?qs.slice(0,1):mixedSet(qs,opts.count);
    if(!bounded.length)return;
    const previous=opts.returnToPrevious?session:null;
    if(previous)pauseCurrentTimer();
    session={mode,ids:bounded.map(q=>q.id),title,index:0,answers:{},selected:{},finished:false,previous,timed:opts.timed===true,remaining:{},expired:{},clockId:null,deadline:null};persistTimed();
    if(location.hash!=="#practice") {history.replaceState(null,"","#practice");updateNav();}
    transition("solve");
  }
  // Diagnostic samples two different idea families per lesson when available.
  // Answers are checked only at the end. Diagnostic evidence remains separate
  // from ordinary practice statistics and is saved exclusively in this browser.
  const diagKey="aster.bank.diagnostic.v1";
  let diag=null;
  const diagPersist=()=>{
    try{if(diag)localStorage.setItem(diagKey,JSON.stringify(diag));else localStorage.removeItem(diagKey);}catch(_){}
  };
  function diagRead(){
    try{
      const d=JSON.parse(localStorage.getItem(diagKey)||"null");
      if(!d||d.version!==1||!Array.isArray(d.ids)||d.ids.length<12||d.ids.length>24||new Set(d.ids).size!==d.ids.length||!Number.isInteger(d.index)||d.index<0||d.index>=d.ids.length||typeof d.done!=="boolean"||!d.answers||typeof d.answers!=="object")return;
      const qs=d.ids.map(id=>data.verified.find(q=>q.id===id));
      if(qs.some(q=>!q)||new Set(qs.map(q=>q.lessonId)).size!==12)return;
      const counts=new Map();
      for(const q of qs){counts.set(q.lessonId,(counts.get(q.lessonId)||0)+1);if(counts.get(q.lessonId)>2)return;}
      if(new Set(qs.map(groupedIdeaId)).size!==qs.length)return;
      const answers={};
      for(const q of qs){const a=d.answers[q.id];if(q.choices.some(c=>c.id===a))answers[q.id]=a;}
      diag={version:1,ids:d.ids.slice(),index:d.index,answers,done:d.done};
    }catch(_){}
  }
  const verifiedDiagAvailable=()=>mode==="verified"&&LESSONS.every(([id])=>data.verified.some(q=>q.lessonId===id));
  const diagQuestions=()=>diag?.ids.map(id=>data.verified.find(q=>q.id===id)).filter(Boolean)||[];
  const diagAnswered=()=>diag?Object.keys(diag.answers).length:0;
  function diagnosticSet(previous=[]){
    const previousIds=new Set(previous), picked=[], second=[];
    const byRank=(q)=>Number(previousIds.has(q.id))*4+Number(Object.hasOwn(saved.verified.stats,q.id))*2;
    function candidate(qs,difficulties){
      return qs.slice().sort((a,b)=>byRank(a)-byRank(b)||difficulties.indexOf(a.difficulty)-difficulties.indexOf(b.difficulty)||a.id.localeCompare(b.id))[0];
    }
    for(const [id] of LESSONS){
      const qs=data.verified.filter(q=>q.lessonId===id);
      const first=candidate(qs,["easy","medium","hard"]); if(!first)continue;
      picked.push(first);
      const next=candidate(qs.filter(q=>groupedIdeaId(q)!==groupedIdeaId(first)),["medium","hard","easy"]);
      if(next)second.push(next);
    }
    return [...picked,...second];
  }
  function launchDiagnostic(replace=false){
    if(!verifiedDiagAvailable())return;
    if(diag&&!replace){transition(diag.done?"diagnostic-result":"diagnostic-solve");return;}
    if(diag&&replace&&!window.confirm("هل تريد بدء تشخيص جديد؟ سيحل محل نتيجة التشخيص السابقة في هذا المتصفح."))return;
    const questions=diagnosticSet(diag?.ids||[]);
    if(questions.length<12)return;
    diag={version:1,ids:questions.map(q=>q.id),index:0,answers:{},done:false};diagPersist();
    transition("diagnostic-solve");
  }
  function diagnosticLanding(){
    if(mode!=="verified")return;
    const available=verifiedDiagAvailable(), count=available?diagnosticSet().length:0;
    const info=add(el("div","bank-diagnostic-copy"),el("span","bank-kicker","ASTER • LEVEL CHECK"),el("h2","","تحديد المستوى"),el("p","","اختبار تشخيصي قصير يختار أفكارًا مختلفة من الدروس، ثم يقترح تدريبًا مناسبًا للإجابات."));
    info.append(el("p","bank-count",available?(arab(count)+" سؤالًا • جميع الدروس الـ"+arab(12)+" • لا توقيت إجباري"):"يتاح التشخيص بعد توفر أسئلة مراجعة في جميع الدروس."));
    if(diag)info.append(el("p","bank-count",diag.done?"توجد نتيجة تشخيص محفوظة في هذا المتصفح.":"تمت الإجابة عن "+arab(diagAnswered())+" من "+arab(diag.ids.length)+" سؤالًا."));
    const actions=add(el("div","diag-actions"),button(diag?(diag.done?"عرض نتيجة تحديد المستوى":"متابعة التشخيص"):"ابدأ التشخيص","bank-action",()=>launchDiagnostic(),!available,{id:"bankDiagnosticStart"}));
    if(diag?.done)actions.append(button("تشخيص جديد","bank-secondary",()=>launchDiagnostic(true)));
    root.append(add(el("section","bank-panel bank-diagnostic-card"),info,actions));
  }
  function jumpDiag(i){if(!diag||i<0||i>=diag.ids.length)return;diag.index=i;diagPersist();transition("diagnostic-solve");}
  function finishDiag(){
    if(!diag)return;
    const missing=diag.ids.length-diagAnswered();
    if(missing&&!window.confirm("تبقّى "+arab(missing)+" سؤالًا بلا إجابة. هل تريد عرض نتيجة جزئية؟"))return;
    diag.done=true;diagPersist();if(diagAnswered()>0)recordStreak();transition("diagnostic-result");
  }
  // Scratch work is ephemeral, isolated from answer records and each practice/diagnostic session.
  const scratchSessions=new WeakMap();
  let closeScratch=null,activeScratch=null;
  const scratchPrefs={color:"ink",weight:"medium",penOnly:false};
  function scratchAction(q,owner){
    return button("سبورة الحل","bank-secondary bank-scratch-open",e=>{if(activeScratch?.q.id===q.id&&activeScratch.owner===owner)closeScratch?.(true);else openScratch(q,owner,e.currentTarget);},false,{"aria-expanded":"false","aria-controls":"bankScratchPanel","data-scratch-id":q.id});
  }
  function openScratch(q,owner,trigger,focus=true){
    if(closeScratch)closeScratch(false);
    const card=trigger.closest(".question");if(!card)return;
    let boards=scratchSessions.get(owner);
    if(!boards){boards=new Map();scratchSessions.set(owner,boards);}
    let history=boards.get(q.id);
    if(!history){history=[];boards.set(q.id,history);}
    const dialog=el("section","bank-scratch-panel",null,{"aria-labelledby":"scratchTitle",id:"bankScratchPanel"});
    const title=el("h2","","سبورة الحل",{id:"scratchTitle"});
    const close=button("إغلاق ×","bank-secondary",()=>cleanup(true),false,{"aria-label":"إغلاق سبورة الحل"});
    const header=add(el("div","bank-scratch-header"),title,close);
    const pen=button("قلم","bank-secondary",()=>selectTool("pen"),false,{"aria-pressed":"true"});
    const erase=button("ممحاة","bank-secondary",()=>selectTool("erase"),false,{"aria-pressed":"false"});
    const undo=button("تراجع","bank-secondary",()=>{endStroke();history.pop();redraw();},true);
    const clear=button("مسح الكل","bank-secondary",()=>{endStroke();history.push({kind:"clear"});redraw();},true);
    const tools=add(el("div","bank-scratch-tools",null,{role:"group","aria-label":"أدوات الرسم"}),pen,erase,undo,clear);
    const colors=el("div","bank-scratch-colors",null,{role:"group","aria-label":"لون القلم"});
    const names={ink:"افتراضي",gold:"ذهبي",blue:"أزرق",red:"أحمر",green:"أخضر"};
    for(const [id,name] of Object.entries(names)){
      const swatch=button("","bank-scratch-swatch",()=>{endStroke();scratchPrefs.color=id;selectTool("pen");syncPrefs();},false,{"aria-label":name,title:name,"aria-pressed":String(scratchPrefs.color===id),"data-color":id});
      swatch.append(el("i","",null,{"aria-hidden":"true"}));colors.append(swatch);
    }
    const weights=el("div","bank-scratch-weights",null,{role:"group","aria-label":"سمك القلم"});
    for(const [id,name] of [["thin","رفيع"],["medium","متوسط"],["thick","عريض"]])weights.append(button(name,"bank-secondary",()=>{endStroke();scratchPrefs.weight=id;selectTool("pen");syncPrefs();},false,{"aria-pressed":String(scratchPrefs.weight===id),"data-weight":id}));
    const penOnly=button("قلم فقط","bank-secondary bank-scratch-penonly",()=>{endStroke();scratchPrefs.penOnly=!scratchPrefs.penOnly;syncPrefs();},false,{"aria-pressed":String(scratchPrefs.penOnly),title:"عند التفعيل لا يرسم اللمس أو الفأرة؛ يلزم قلم يتعرف عليه المتصفح."});
    const options=add(el("div","bank-scratch-options"),colors,add(el("div","bank-scratch-prefrow"),weights,penOnly));
    const canvas=el("canvas","bank-scratch-canvas",null,{"aria-label":"مساحة الرسم الحر"});
    const area=add(el("div","bank-scratch-area"),canvas);
    const tip=el("p","bank-scratch-tip","ارسم بالقلم أو بالإصبع. تبقى رسوماتك خلال جلسة التدريب فقط.");
    dialog.append(header,tools,options,area,tip);
    const main=el("div","bank-scratch-main");
    while(card.firstChild)main.append(card.firstChild);
    card.append(main,dialog);card.classList.add("bank-scratch-expanded");
    trigger.setAttribute("aria-expanded","true");activeScratch={q,owner};
    const wide=window.matchMedia("(min-width: 900px)");
    function place(){
      if(wide.matches)card.append(dialog);
      else trigger.closest(".bank-scratch-entry").after(dialog);
    }
    place();wide.addEventListener("change",place);
    const ctx=canvas.getContext("2d");
    let tool="pen", stroke=null, pointer=null, disposed=false;
    const thickness={thin:0.0035,medium:0.0055,thick:0.010};
    function syncPrefs(){
      for(const b of colors.children)b.setAttribute("aria-pressed",String(b.dataset.color===scratchPrefs.color));
      for(const b of weights.children)b.setAttribute("aria-pressed",String(b.dataset.weight===scratchPrefs.weight));
      penOnly.setAttribute("aria-pressed",String(scratchPrefs.penOnly));
      tip.textContent=scratchPrefs.penOnly?"قلم فقط: اللمس والفأرة لا يرسمان. يعتمد على تعرف المتصفح على القلم.":"ارسم بالقلم أو بالإصبع. تبقى رسوماتك خلال جلسة التدريب فقط.";
    }
    function selectTool(next){endStroke();tool=next;pen.setAttribute("aria-pressed",String(next==="pen"));erase.setAttribute("aria-pressed",String(next==="erase"));canvas.dataset.tool=next;}
    function point(e){
      const r=canvas.getBoundingClientRect();
      return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
    }
    function paint(op,w,h){
      if(op.kind==="clear"){ctx.clearRect(0,0,w,h);return;}
      if(!op.points.length)return;
      ctx.globalCompositeOperation=op.kind==="erase"?"destination-out":"source-over";
      ctx.strokeStyle=ctx.fillStyle=op.kind==="erase"?"#000":getComputedStyle(canvas).getPropertyValue("--scratch-"+(op.color||"ink")).trim();
      ctx.lineWidth=w*(op.kind==="erase"?0.045:(thickness[op.weight]||thickness.medium));ctx.lineCap=ctx.lineJoin="round";
      const [x,y]=op.points[0];ctx.beginPath();ctx.arc(x*w,y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();
      if(op.points.length>1){ctx.beginPath();ctx.moveTo(x*w,y*h);for(let i=1;i<op.points.length;i++)ctx.lineTo(op.points[i][0]*w,op.points[i][1]*h);ctx.stroke();}
      ctx.globalCompositeOperation="source-over";
    }
    function redraw(){
      if(disposed||!ctx)return;
      const r=canvas.getBoundingClientRect(), dpr=Math.min(3,window.devicePixelRatio||1);
      if(!r.width||!r.height)return;
      const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.clearRect(0,0,w,h);
      let first=0;
      for(let i=history.length-1;i>=0;i--)if(history[i].kind==="clear"){first=i+1;break;}
      for(let i=first;i<history.length;i++)paint(history[i],w,h);
      if(stroke)paint(stroke,w,h);
      undo.disabled=!history.length&&!stroke;
      clear.disabled=history.length===first&&!stroke;
    }
    function endStroke(){
      if(!stroke)return;
      const old=pointer;history.push(stroke);stroke=null;pointer=null;
      if(old!==null&&canvas.hasPointerCapture(old))canvas.releasePointerCapture(old);
      redraw();
    }
    canvas.addEventListener("pointerdown",e=>{
      if(pointer!==null||(scratchPrefs.penOnly&&e.pointerType!=="pen")||(e.pointerType==="mouse"&&e.button!==0))return;
      e.preventDefault();pointer=e.pointerId;stroke={kind:tool,color:scratchPrefs.color,weight:scratchPrefs.weight,points:[point(e)]};canvas.setPointerCapture(pointer);redraw();
    });
    canvas.addEventListener("pointermove",e=>{
      if(pointer!==e.pointerId||!stroke)return;
      const events=e.getCoalescedEvents?.()||[];
      for(const event of events.length?events:[e])stroke.points.push(point(event));
      redraw();
    });
    canvas.addEventListener("pointerup",e=>{if(pointer===e.pointerId){stroke.points.push(point(e));endStroke();}});
    canvas.addEventListener("pointercancel",e=>{if(pointer===e.pointerId)endStroke();});
    canvas.addEventListener("lostpointercapture",e=>{if(pointer===e.pointerId)endStroke();});
    const observer=new ResizeObserver(redraw);observer.observe(canvas);
    function onKey(e){if(e.key==="Escape"&&!closeFolder){e.preventDefault();cleanup(true);}}
    document.addEventListener("keydown",onKey);
    function cleanup(restore=true){
      if(disposed)return;
      endStroke();disposed=true;observer.disconnect();wide.removeEventListener("change",place);document.removeEventListener("keydown",onKey);
      closeScratch=null;activeScratch=null;trigger.setAttribute("aria-expanded","false");
      dialog.remove();while(main.firstChild)card.append(main.firstChild);main.remove();card.classList.remove("bank-scratch-expanded");
      if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});
    }
    closeScratch=cleanup;
    syncPrefs();if(focus)close.focus({preventScroll:true});redraw();
  }
  function diagnosticSolve(focusId){
    if(!diag||diag.done||mode!=="verified"){view="landing";landing();return;}
    const q=diagQuestions()[diag.index];if(!q){view="landing";landing();return;}
    const total=diag.ids.length, count=diagAnswered(), chosen=diag.answers[q.id];
    const info=add(el("div",""),heading("اختبار تحديد المستوى"),el("p","","السؤال "+arab(diag.index+1)+" من "+arab(total)+" • الإجابات المسجلة: "+arab(count)));
    const progress=el("div","bank-progress",null,{role:"progressbar","aria-valuemin":0,"aria-valuemax":total,"aria-valuenow":count,"aria-label":"تقدم التشخيص"}), bar=el("i","");bar.style.width=count/total*100+"%";progress.append(bar);info.append(progress);
    root.append(add(el("div","bank-qheader"),info,button("حفظ والعودة إلى البنك","bank-secondary",()=>transition("landing"))));
    const card=add(el("article","bank-panel question"),el("div","q-meta",lessonNames.get(q.lessonId)+" • "+difficultyNames[q.difficulty]),mathText("h2","q-title",q.prompt));
    const figure=diagram(q);if(figure)card.append(figure);
    card.append(add(el("div","bank-scratch-entry"),scratchAction(q,diag)));
    const opts=el("div","q-options",null,{role:"group","aria-label":"خيارات الإجابة"});
    q.choices.forEach((c,i)=>{
      const selected=chosen===c.id;
      const b=button("","q-option"+(selected?" selected":""),()=>{diag.answers[q.id]=c.id;diagPersist();render("diag-choice-"+i);},false,{id:"diag-choice-"+i,"aria-pressed":selected,"aria-label":letters[i]+": "+c.text});
      b.append(el("span","letter",letters[i]),mathText("b","",c.text));opts.append(b);
    });
    card.append(opts,el("p","bank-tip","يمكن تغيير الاختيار قبل إنهاء التشخيص. يظهر التصحيح عند عرض النتيجة."));
    const last=diag.index===total-1;
    card.append(add(el("div","q-actions"),
      button("‹ السابق","bank-secondary",()=>jumpDiag(diag.index-1),diag.index===0),
      button("ترك دون إجابة","bank-secondary",()=>{delete diag.answers[q.id];diagPersist();if(last)finishDiag();else jumpDiag(diag.index+1);}),
      button(last?"عرض النتيجة ←":"التالي ←","bank-action",()=>last?finishDiag():jumpDiag(diag.index+1),!chosen,{id:"diagNext"})));
    const aside=add(el("aside","bank-panel q-aside"),el("h3","","أسئلة التشخيص"),el("p","","انتقل إلى أي سؤال لتعديل الإجابة."));
    const nav=el("div","q-nav");
    diag.ids.forEach((id,i)=>{
      const current=diag.index===i, answered=Object.hasOwn(diag.answers,id);
      nav.append(button(arab(i+1)+(answered?" •":""),(answered?"diag-answered ":"")+(current?"current":""),()=>jumpDiag(i),false,{"aria-current":current?"step":"false","aria-label":"السؤال "+arab(i+1)+(answered?"، تمت الإجابة":"، لم تتم الإجابة")}));
    });
    aside.append(nav,el("p","bank-count","النقطة تعني أن الإجابة مسجلة، ولا تدل على صحتها."),button("إنهاء وعرض النتيجة","bank-secondary",finishDiag,false,{id:"diagFinish"}));
    root.append(add(el("div","solve-grid"),card,aside));
    if(focusId)requestAnimationFrame(()=>document.getElementById(focusId)?.focus({preventScroll:true}));
  }
  function diagPractice(qs,title,allowRepeat=false){
    const unique=[...new Map(qs.map(q=>[q.id,q])).values()], testIds=new Set(diag?.ids||[]);
    let fresh=unique.filter(q=>!testIds.has(q.id)&&!Object.hasOwn(saved.verified.stats,q.id));
    if(!fresh.length)fresh=unique.filter(q=>!testIds.has(q.id));
    if(!fresh.length&&allowRepeat)fresh=unique;
    if(!fresh.length)return;
    chooseCount(fresh,title);
  }
  function diagnosticResult(){
    if(!diag?.done||mode!=="verified"){view="landing";landing();return;}
    const qs=diagQuestions(), correct=qs.filter(q=>diag.answers[q.id]===q.correctChoiceId), wrong=qs.filter(q=>Object.hasOwn(diag.answers,q.id)&&diag.answers[q.id]!==q.correctChoiceId), skipped=qs.filter(q=>!Object.hasOwn(diag.answers,q.id));
    root.append(hero("نتيجة تحديد المستوى","نتيجة عينة من الأسئلة فقط، وليست حكمًا على إتقان الدرس أو الأفكار التي لم تُختبر.","ASTER • LEVEL CHECK",button("تشخيص جديد","bank-action",()=>launchDiagnostic(true))));
    root.append(add(el("div","result-top diag-result-stats"),stats("إجابات صحيحة",arab(correct.length),"من "+arab(qs.length)+" سؤالًا"),stats("تحتاج مراجعة",arab(wrong.length),"إجابات غير صحيحة"),stats("بلا إجابة",arab(skipped.length),"لم تُحسب ضمن الإجابات")));
    const missed=wrong.map(groupedIdeaId), related=data.verified.filter(q=>missed.includes(groupedIdeaId(q))&&!diag.ids.includes(q.id));
    if(wrong.length)root.append(add(el("section","bank-empty diag-priority"),add(el("div",""),el("h3","","الأولوية الآن"),el("p","",related.length?"التدرّب على الأفكار التي ظهرت فيها أخطاء، بأسئلة أخرى إن توفرت.":"مراجعة الأسئلة غير الصحيحة قبل الانتقال إلى أفكار أخرى.")),button(related.length?"ابدأ تدريب الأولويات":"أعد الأسئلة غير الصحيحة","bank-action",()=>diagPractice(related.length?related:wrong,"تدريب الأولويات",!related.length))));
    else if(skipped.length)root.append(add(el("section","bank-empty diag-priority"),add(el("div",""),el("h3","","استكمل العينة"),el("p","","لم تظهر أخطاء في الإجابات المسجلة، لكن بعض الأسئلة بقيت بلا إجابة.")),button("تدريب الأفكار غير المجاب عنها","bank-action",()=>diagPractice(data.verified.filter(q=>skipped.some(s=>groupedIdeaId(s)===groupedIdeaId(q))),"تدريب الأفكار غير المجاب عنها",true))));
    else root.append(add(el("section","bank-empty diag-priority"),add(el("div",""),el("h3","","أداء جيد في العينة"),el("p","","جميع إجابات هذه العينة صحيحة. استمر في أفكار أخرى لم يشملها التشخيص.")),button("تدريب أفكار أخرى","bank-action",()=>diagPractice(data.verified.filter(q=>!qs.some(s=>groupedIdeaId(s)===groupedIdeaId(q))),"تدريب أفكار أخرى"),!data.verified.some(q=>!qs.some(s=>groupedIdeaId(s)===groupedIdeaId(q))))));
    root.append(add(el("div","bank-row"),el("h2","","التوصيات حسب الدرس"),el("span","bank-count","الأولوية للأخطاء ثم الأسئلة بلا إجابة")));
    const rows=LESSONS.map(([id,name])=>{
      const sample=qs.filter(q=>q.lessonId===id), errors=wrong.filter(q=>q.lessonId===id), absent=skipped.filter(q=>q.lessonId===id), goods=correct.filter(q=>q.lessonId===id);
      return {id,name,sample,errors,absent,goods};
    }).sort((a,b)=>b.errors.length-a.errors.length||b.absent.length-a.absent.length);
    const host=el("div","diag-lesson-grid");
    for(const d of rows){
      const row=add(el("article","bank-panel diag-lesson"),el("h3","",d.name),
        el("p","bank-count",arab(d.goods.length)+" صحيحة • "+arab(d.errors.length)+" تحتاج مراجعة • "+arab(d.absent.length)+" بلا إجابة"));
      const flag=d.errors.length?"أفكار تحتاج مراجعة":d.absent.length?"العينة غير مكتملة":"صحيحة في العينة فقط";
      row.append(el("span","diag-state "+(d.errors.length?"diag-needs-review":d.absent.length?"diag-unknown":"diag-positive"),flag));
      for(const q of [...d.errors,...d.absent]){
        const hasError=d.errors.includes(q), siblings=data.verified.filter(x=>groupedIdeaId(x)===groupedIdeaId(q)&&x.id!==q.id);
        const item=add(el("div","diag-topic"),el("p","",q.topic+" • "+(hasError?"إجابة غير صحيحة":"بلا إجابة")),add(el("div","diag-actions"),lawLink(q),button(siblings.length?"تدريب الفكرة":"إعادة سؤال العينة","bank-secondary",()=>diagPractice(siblings.length?siblings:[q],"تدريب "+q.topic,!siblings.length))));
        row.append(item);
      }
      const other=data.verified.filter(q=>q.lessonId===d.id&&!d.sample.some(s=>groupedIdeaId(s)===groupedIdeaId(q)));
      const untested=groupByIdea(other).length;
      row.append(el("p","bank-count",untested?"لم يشمل التشخيص "+arab(untested)+" من أفكار هذا الدرس.": "لم تتوفر أفكار إضافية خارج العينة حاليًا."));
      if(untested)row.append(button("تدريب أفكار لم تُختبر","bank-secondary",()=>diagPractice(other,"تدريب "+d.name)));
      host.append(row);
    }
    root.append(host);
    const details=add(el("details","bank-panel diag-review"),el("summary","","عرض إجابات التشخيص وحلولها"));
    const list=el("div","review-list");[...wrong,...skipped,...correct].forEach(q=>{
      // Do not expose a nested session action that assumes ordinary practice.
      const item=reviewItem(q,diag.answers[q.id],diag.ids.indexOf(q.id)+1);
      item.querySelectorAll(".bank-same-idea,.bank-no-sibling").forEach(n=>n.remove());
      list.append(item);
    });details.append(list);root.append(details);
    root.append(add(el("div","bank-footer-actions"),button("العودة إلى البنك","bank-secondary",()=>transition("landing")),button("مسح نتيجة التشخيص","bank-secondary bank-danger",()=>{
      if(!window.confirm("هل تريد حذف نتيجة التشخيص المحلي؟ لن تُمسح محاولات التدريب العادي."))return;diag=null;diagPersist();transition("landing");
    })),el("p","bank-tip","تُحفظ معرّفات أسئلة التشخيص واختياراتها والتقدم محليًا في متصفح الجهاز. لا تُرسل إلى خادم، ولا تعني هذه العينة قياسًا شاملاً للإتقان."));
  }
  const svgNS="http://www.w3.org/2000/svg";
  function svgNode(tag,attrs,text){
    const n=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!=null)n.textContent=text;return n;
  }
  function primitiveNode(p){
    const kind=primitiveKind(p),cls="geom-"+p.role;
    const attrs={class:cls};
    if(kind==="line")return svgNode("line",{...attrs,x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2});
    if(kind==="polygon")return svgNode("polygon",{...attrs,points:p.points.map(pt=>pt.join(",")).join(" ")});
    if(kind==="circle")return svgNode("circle",{...attrs,cx:p.cx,cy:p.cy,r:p.r});
    if(kind==="rect")return svgNode("rect",{...attrs,x:p.x,y:p.y,width:p.width,height:p.height});
    if(kind==="text")return svgNode("text",{class:"geom-label",x:p.x,y:p.y,"text-anchor":p.anchor||"middle"},arab(p.text));
    const delta=sweep(p.start,p.end),[x0,y0]=pointAt(p,p.start),[x1,y1]=pointAt(p,p.start+delta);
    if(delta===360&&kind==="sector")return svgNode("circle",{...attrs,cx:p.cx,cy:p.cy,r:p.r});
    let path=(kind==="sector"?"M"+p.cx+" "+p.cy+" L":"M")+x0+" "+y0;
    if(delta===360){
      const [xm,ym]=pointAt(p,p.start+180);
      path+=" A"+p.r+" "+p.r+" 0 0 0 "+xm+" "+ym+" A"+p.r+" "+p.r+" 0 0 0 "+x0+" "+y0;
    }else path+=" A"+p.r+" "+p.r+" 0 "+(delta>180?1:0)+" 0 "+x1+" "+y1;
    if(kind==="sector")path+=" Z";
    return svgNode("path",{...attrs,d:path});
  }
  function diagram(q){
    if(!q.diagram)return null;
    const d=q.diagram, svg=svgNode("svg",{viewBox:"-8 -8 316 196",role:"img","aria-label":q.prompt});
    const text=(x,y,t,anchor="middle")=>svgNode("text",{x,y,"text-anchor":anchor},t);
    if(d.type==="rightTriangle"){
      const scale=Math.min(145/d.horizontal,108/d.vertical),v=d.vertical*scale,h=d.horizontal*scale;
      const x=150-h/2,y=144,top=y-v,right=x+h,m=Math.min(15,v*.25,h*.25);
      svg.append(svgNode("path",{class:"outline",d:"M"+x+" "+y+" L"+x+" "+top+" L"+right+" "+y+" Z"}),svgNode("path",{class:"mark",d:"M"+x+" "+(y-m)+" H"+(x+m)+" V"+y}),text(x-10,top+v/2,arab(d.vertical),"end"),text(x+h/2,y+22,arab(d.horizontal)),text(x+h*.53+5,top+v*.53-9,d.hypotenuseLabel));
    }else if(d.type==="radiusCircle"){
      const x=150,y=90,r=67;
      svg.append(svgNode("circle",{class:"outline",cx:x,cy:y,r}),svgNode("line",{class:"mark",x1:x,y1:y,x2:x+r,y2:y}),svgNode("circle",{cx:x,cy:y,r:3,fill:"currentColor"}),text(x+r*.52,y-9,arab(d.radius)));
    }else if(d.type==="geometry")svg.append(...d.primitives.map(primitiveNode));
    return add(el("div","q-diagram"),svg);
  }
  function sameIdeaAction(q){
    const sibling=currentQuestions().find(candidate=>candidate.id!==q.id&&groupedIdeaId(candidate)===groupedIdeaId(q)&&!Object.hasOwn(saved[mode].stats,candidate.id)&&!Object.hasOwn(saved[mode].mistakes,candidate.id)&&(!session||!Object.hasOwn(session.answers,candidate.id)));
    if(!sibling)return el("p","bank-count bank-no-sibling","لا يوجد سؤال جديد غير مُجاب عنه من هذه الفكرة حاليًا.");
    return button("تدرّب على نفس الفكرة","bank-action bank-same-idea",()=>{
      if(session&&session.ids.includes(sibling.id)&&!session.finished){go(session.ids.indexOf(sibling.id));return;}
      start([sibling],"تدريب "+q.topic,{single:true,returnToPrevious:!!session,timed:session?.timed===true});
    });
  }
  function previousSessionAction(){
    if(!session?.previous)return null;
    return button("العودة إلى التدريب السابق","bank-secondary",()=>{
      pauseCurrentTimer();session=session.previous;persistTimed();transition(session.finished?"result":"solve");
    });
  }
  function checkedCount(){return session?Object.keys(session.answers).length:0;}
  function solve(focusId){
    if(!session||session.mode!==mode||!session.ids.length){view="landing";landing();return;}
    const q=findQuestion(session.ids[session.index]);if(!q){session=null;view="landing";landing();return;}
    ensureTimer(q);
    const checked=Object.hasOwn(session.answers,q.id), expired=session.expired?.[q.id]===true, locked=checked||expired, selected=session.selected[q.id], total=session.ids.length;
    const header=el("div","bank-qheader"), title=add(el("div",""),heading(session.title),el("p","","السؤال "+arab(session.index+1)+" من "+arab(total)+" • تمت الإجابة: "+arab(checkedCount())));
    title.style.flex="1";
    const countdown=session.timed?timerBadge(q,session):null;if(countdown)title.append(countdown);
    const progress=el("div","bank-progress",null,{role:"progressbar","aria-valuemin":"0","aria-valuemax":total,"aria-valuenow":checkedCount(),"aria-label":"تقدم التدريب"});
    const bar=el("i","");bar.style.width=(checkedCount()/total*100)+"%";progress.append(bar);title.append(progress);header.append(title,previousSessionAction()||button("العودة إلى البنك","bank-secondary",()=>transition("landing")));
    root.append(header);
    const question=add(el("article","bank-panel question"),add(el("div","q-meta"),el("span","q-pill",difficultyNames[q.difficulty]),el("span","",lessonNames.get(q.lessonId)+" • "+q.topic)),mathText("h2","q-title",q.prompt));
    if(mode==="verified")question.querySelector(".q-meta").append(bookmarkButton(q));
    const figure=diagram(q);if(figure)question.append(figure);
    if(mode==="verified")question.append(add(el("div","bank-scratch-entry"),scratchAction(q,session)));
    const options=el("div","q-options",null,{role:"group","aria-label":"خيارات الإجابة"});
    q.choices.forEach((c,i)=>{
      const isSelected=selected===c.id, correct=checked&&c.id===q.correctChoiceId, wrong=checked&&isSelected&&!correct;
      const b=button("", "q-option"+(isSelected?" selected":"")+(correct?" correct":"")+(wrong?" incorrect":""),()=>{
        if(settleExpired(q)){render("bankTimeExpired");return;}
        session.selected[q.id]=c.id;persistTimed();render("choice-"+c.id);
      },locked,{"aria-pressed":isSelected,id:"choice-"+c.id,"aria-label":letters[i]+": "+c.text});
      b.append(el("span","letter",letters[i]),mathText("b","",c.text));
      if(correct||wrong)b.append(el("small","option-mark",correct?"✓ صحيحة":"× غير صحيحة"));
      options.append(b);
    });
    question.append(options);
    if(expired)question.append(add(el("div","bank-time-expired",null,{id:"bankTimeExpired",role:"status",tabindex:"-1"}),el("strong","","انتهى الوقت"),el("p","",checked?"تم التحقق من الإجابة المختارة.":"لم تتم الإجابة عن هذا السؤال.")));
    if(checked){
      const good=session.answers[q.id]===q.correctChoiceId;
      const feedback=add(el("div","bank-feedback"+(good?"":" bad"),null,{role:"status",tabindex:"-1",id:"bankFeedback"}),el("strong","",good?"إجابة صحيحة":"إجابة غير صحيحة"),mathText("p","",q.explanation));
      const feedbackActions=add(el("div","bank-feedback-actions"),lawLink(q));if(!good)feedbackActions.append(sameIdeaAction(q));feedback.append(feedbackActions);question.append(feedback);
    }
    const actions=el("div","q-actions");
    actions.append(button("‹ السابق","bank-secondary",()=>go(session.index-1),session.index===0));
    if(!locked)actions.append(button(session.index+1===total?"عرض النتيجة ←":"التالي ←","bank-secondary",()=>{
      if(session.index+1<total){go(session.index+1);return;}
      const unanswered=session.ids.filter(id=>!Object.hasOwn(session.answers,id)&&!session.selected[id]).length;
      const msg="سيتم تصحيح جميع الإجابات المختارة."+ (unanswered?" بقي "+arab(unanswered)+" دون إجابة.":"")+" هل تريد عرض النتيجة؟";
      if(window.confirm(msg))finish();
    },false,{id:"bankNext",title:"المتابعة دون التحقق من الإجابة"}));
    if(!locked)actions.append(button("تحقق من الإجابة","bank-action",()=>{
      if(settleExpired(q)){render("bankTimeExpired");return;}
      if(!selected)return;
      submitAnswer(q,selected);pauseCurrentTimer();render("bankFeedback");
    },!selected,{id:"bankCheck"}));
    else actions.append(button(session.index+1===total?"عرض النتيجة ←":"التالي ←","bank-action",()=>session.index+1<total?go(session.index+1):finish(),false,{id:"bankNext"}));
    question.append(actions);
    const aside=add(el("aside","bank-panel q-aside"),el("h3","","أسئلة التدريب"),el("p","","انتقل إلى أي سؤال"));
    const nav=el("div","q-nav"),windowSize=20,windowStart=Math.floor(session.index/windowSize)*windowSize,windowEnd=Math.min(total,windowStart+windowSize);
    session.ids.slice(windowStart,windowEnd).forEach((id,offset)=>{
      const i=windowStart+offset,item=findQuestion(id),answer=session.answers[id],current=i===session.index,timedOut=session.expired?.[id]===true;
      nav.append(button(arab(i+1)+(answer?(answer===item.correctChoiceId?" ✓":" ×"):timedOut?" –":""),(answer?(answer===item.correctChoiceId?"completed":"incorrect"):timedOut?"timed-out":"")+(current?" current":""),()=>go(i),false,{"aria-current":current?"step":"false","aria-label":"السؤال "+arab(i+1)}));
    });
    if(total>windowSize)aside.append(add(el("div","bank-nav-window"),button("السابق","bank-secondary",()=>go(Math.max(0,windowStart-windowSize)),windowStart===0,{"aria-label":"مجموعة الأسئلة السابقة"}),el("span","bank-count",arab(windowStart+1)+"–"+arab(windowEnd)),button("التالي","bank-secondary",()=>go(windowEnd),windowEnd===total,{"aria-label":"مجموعة الأسئلة التالية"})));
    aside.append(nav,add(el("div","q-legend"),el("span","","صحيح"),el("span","","الحالي"),el("span","","لم يُحل")),button("إنهاء التدريب","bank-secondary",finish,false,{id:"bankFinish"}));
    root.append(add(el("div","solve-grid"),question,aside));
    if(focusId)requestAnimationFrame(()=>document.getElementById(focusId)?.focus({preventScroll:true}));
  }
  function go(index){if(index<0||index>=session.ids.length)return;if(index!==session.index)pauseCurrentTimer();session.index=index;persistTimed();transition("solve");}
  function finish(){
    pauseCurrentTimer();
    let graded=false;
    for(const id of session.ids){
      if(Object.hasOwn(session.answers,id)||session.expired[id]||!session.selected[id])continue;
      const q=findQuestion(id);
      if(q&&submitAnswer(q,session.selected[id],true))graded=true;
    }
    if(graded){persist();if(mode==="verified")recordStreak();}
    session.finished=true;persistTimed();transition("result");
  }
  function stats(label,n,sub){
    return add(el("div","bank-panel result-stat"),el("p","",label),el("strong","",n),el("p","",sub));
  }
  function reviewItem(q,answer,number){
    const good=answer===q.correctChoiceId, pending=answer===undefined;
    const desc=pending?"لم تتم الإجابة":"إجابتك: "+choiceText(q,answer)+" • الإجابة الصحيحة: "+choiceText(q,q.correctChoiceId);
    const item=add(el("article","bank-panel review-item"),el("span","checkmark"+(!good&&!pending?" bad":""),pending?"–":good?"✓":"×"),add(el("div",""),el("h3","",(number?"السؤال "+arab(number)+" • ":"")+q.topic),el("p","",desc)),el("span","review-link",pending?"لم يُحل":good?"صحيح":"يحتاج مراجعة"));
    const detail=add(el("details",""),el("summary","","عرض السؤال والحل"),mathText("p","",q.prompt));
    const fig=diagram(q);if(fig)detail.append(fig);
    const detailActions=add(el("div","bank-feedback-actions"),lawLink(q));if(!good&&!pending)detailActions.append(sameIdeaAction(q));
    detail.append(mathText("p","","الإجابة الصحيحة: "+choiceText(q,q.correctChoiceId)),mathText("p","",q.explanation),detailActions);item.append(detail);
    return item;
  }
  function result(){
    if(!session||!session.finished){view="landing";landing();return;}
    const all=session.ids.map(findQuestion).filter(Boolean),checked=all.filter(q=>session.answers[q.id]!==undefined),correct=checked.filter(q=>session.answers[q.id]===q.correctChoiceId),wrong=checked.filter(q=>session.answers[q.id]!==q.correctChoiceId),unanswered=all.length-checked.length;
    root.append(hero("نتيجتك في "+session.title,"مراجعة الإجابات والتدريب على النقاط التي تحتاج إلى تحسين.","ASTER • REVIEW",button("↻ أعد المحاولة","bank-action",()=>start(all,session.title,{count:all.length,timed:session.timed===true}))));
    const percent=all.length?Math.round(correct.length/all.length*100):0;
    root.append(add(el("div","result-top"),stats("النتيجة",arab(percent)+"٪",arab(correct.length)+" من "+arab(all.length)+" أسئلة"),stats("إجابات صحيحة",arab(correct.length),"إجابات تم التحقق منها"),stats("إجابات خاطئة",arab(wrong.length),arab(unanswered)+" لم تتم الإجابة")));
    let encouragement;
    if(!checked.length)encouragement=["فرصة لبداية جديدة","لم تُسجّل إجابات في هذا التدريب. جرّب مرة أخرى، وخذ وقتك في الحل."];
    else if(correct.length===all.length)encouragement=["أبدعت! أتقنت هذا التدريب ✦","كل الإجابات صحيحة. استمر على هذا المستوى، وجرّب أفكارًا جديدة."];
    else if(percent>=80)encouragement=["أداء ممتاز ✦","أنت قريب من الإتقان الكامل. راجع ما تبقّى من الأسئلة لتثبيت مستواك."];
    else if(percent>=50)encouragement=["تقدّم جيد","راجع الأخطاء والأسئلة التي لم تُحل، وحاول من جديد. مع كل تدريب يتحسّن مستواك."];
    else encouragement=["استمر، كل محاولة تقرّبك من الإتقان","الأخطاء فرصة لفهم الفكرة بشكل أعمق. راجعها ثم أعد التدريب، ولا تتوقف."];
    root.append(add(el("div","bank-panel bank-result-encouragement",null,{role:"status"}),el("h3","",encouragement[0]),el("p","bank-count",encouragement[1])));
    root.append(add(el("div","bank-row"),el("h2","","مراجعة الإجابات"),el("span","q-pill","الأخطاء أولًا")));
    const ordered=[...wrong,...all.filter(q=>session.answers[q.id]===undefined),...correct], list=el("div","review-list");
    let reviewCursor=0;const appendReview=()=>{const boundary=Math.min(ordered.length,reviewCursor+25);for(;reviewCursor<boundary;reviewCursor++){const q=ordered[reviewCursor];list.append(reviewItem(q,session.answers[q.id],session.ids.indexOf(q.id)+1));}more.hidden=reviewCursor>=ordered.length;};
    const more=button("عرض المزيد من الأسئلة","bank-secondary bank-review-more",appendReview);appendReview();root.append(list,more);
    if(wrong.length)root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","تدريب الأخطاء"),el("p","","إعادة محاولة الأسئلة التي تحتاج إلى مراجعة.")),button("تدريب الأخطاء","bank-action",()=>chooseCount(wrong,"مراجعة الأخطاء"))));
    const footer=add(el("div","bank-footer-actions"),button("العودة إلى البنك","bank-secondary",()=>transition("landing")),link("فتح سجل الأخطاء","#mistakes","bank-secondary"));const previous=previousSessionAction();if(previous)footer.prepend(previous);root.append(footer);
  }
  function mistakes(){
    const qs=currentQuestions().filter(q=>Object.hasOwn(saved[mode].mistakes,q.id));
    const totals=localStats(currentQuestions()), groups=groupByIdea(qs);
    root.append(hero("سجل الأخطاء","مراجعة الأخطاء حسب الدرس والفكرة. تُحفظ النتائج في هذا المتصفح فقط.","ASTER • REVIEW",button("تدريب الأخطاء","bank-action",()=>chooseCount(qs,"مراجعة الأخطاء"),!qs.length)));
    const banner=demoBanner();if(banner)root.append(banner);
    root.append(add(el("div","result-top bank-mistake-stats"),stats("أخطاء تحتاج مراجعة",arab(qs.length),"الأفكار: "+arab(groups.length)),stats("المحاولات المسجلة",arab(totals.attempts),"من الإجابات التي تم التحقق منها"),stats("دقة المحاولات",accuracy(currentQuestions()),totals.attempts?"نسبة الصحيحة إلى جميع المحاولات":"لا توجد محاولات بعد")));
    if(!qs.length){
      root.append(add(el("div","bank-empty"),add(el("div",""),el("h3","","لا توجد أخطاء مسجلة"),el("p","",mode==="demo"?"سيظهر الخطأ هنا عند التحقق من إجابة غير صحيحة في المعاينة.":"سيظهر الخطأ هنا عند التحقق من إجابة غير صحيحة.")),link("العودة إلى التدريب","#practice","bank-secondary")));
    }else{
      root.append(add(el("div","bank-panel bank-error-limit"),countPicker(qs,"مراجعة الأخطاء",{id:"bankErrorLimit",startId:"bankErrorStart"})));
      const lessons=new Map();for(const g of groups){if(!lessons.has(g.lessonId))lessons.set(g.lessonId,[]);lessons.get(g.lessonId).push(g);}
      root.append(add(el("div","bank-row"),el("h2","","الأخطاء حسب الدرس والفكرة"),el("span","bank-count","الدروس: "+arab(lessons.size))));
      for(const [lessonId,ideaGroups] of lessons){
        const lessonQs=ideaGroups.flatMap(g=>g.questions),lessonAll=currentQuestions().filter(q=>q.lessonId===lessonId);
        const panel=el("section","bank-panel bank-error-lesson");
        panel.append(add(el("div","bank-idea-head"),add(el("div",""),el("h3","",lessonNames.get(lessonId)),el("p","bank-count","الأخطاء: "+arab(lessonQs.length)+" • دقة المحاولات: "+accuracy(lessonAll))),button("مراجعة أخطاء الدرس","bank-secondary",()=>chooseCount(lessonQs,"مراجعة "+lessonNames.get(lessonId)))));
        for(const g of ideaGroups){
          const all=currentQuestions().filter(q=>groupedIdeaId(q)===g.key),group=el("div","bank-error-group");
          group.append(add(el("div","bank-error-head"),add(el("div",""),el("h4","",g.title),el("p","bank-count","الأخطاء: "+arab(g.questions.length)+" • دقة المحاولات: "+accuracy(all))),add(el("div","bank-error-actions"),lawLink(g.questions[0]),button("تدريب أخطاء الفكرة","bank-action",()=>chooseCount(g.questions,"مراجعة "+g.title)))));
          const details=add(el("details","bank-error-details"),el("summary","","عرض الأسئلة الخاطئة ("+arab(g.questions.length)+")"));
          const list=el("div","review-list");g.questions.forEach(q=>list.append(reviewItem(q,saved[mode].mistakes[q.id])));details.append(list);group.append(details);panel.append(group);
        }
        root.append(panel);
      }
    }
    const footer=add(el("div","bank-footer-actions"),link("العودة إلى التدريب","#practice","bank-secondary"));
    if(qs.length||totals.attempts)footer.append(button("مسح سجل الأخطاء والمحاولات","bank-secondary bank-danger",()=>{
      if(!window.confirm("هل تريد مسح سجل الأخطاء والمحاولات المحفوظ في هذا المتصفح؟ لا يمكن التراجع عن المسح."))return;
      saved[mode]={mistakes:{},stats:{}};persist();transition("mistakes");
    }));
    root.append(footer,el("p","bank-tip","يزال السؤال من سجل الأخطاء عند التحقق من الإجابة الصحيحة في محاولة لاحقة. الدقة تُحسب من المحاولات المسجلة فقط."));
  }
  function updateNav(){
    document.querySelectorAll(".navigation a").forEach(a=>{
      const active=a.getAttribute("href")===location.hash&&["#practice","#mistakes"].includes(location.hash);
      a.classList.toggle("current",active);if(active)a.setAttribute("aria-current","page");else if(a.getAttribute("aria-current")==="page")a.removeAttribute("aria-current");
    });
  }
  function render(focusId){
    stopTimer();
    const reopen=activeScratch;
    if(closeScratch)closeScratch(false);
    if(closeFolder)closeFolder();
    if(root.hidden)return;
    root.replaceChildren(crumb());
    if(!ready){root.append(el("h1","","جارٍ تحميل بنك الأسئلة…",{role:"status"}));return;}
    if(loadError){root.append(add(el("div","bank-empty"),el("p","","تعذر قراءة ملفات الأسئلة. لا توجد أسئلة متاحة."),button("إعادة تحميل الصفحة","bank-secondary",()=>location.reload())));return;}
    if(rejected[mode].length)root.append(add(el("div","bank-validation-warning",null,{role:"status"}),el("strong","","أسئلة غير متاحة"),el("p","","تم استبعاد "+arab(rejected[mode].length)+" من الأسئلة التي لم تجتز التحقق من الصيغة. الأسئلة السليمة ما زالت متاحة.")));
    if(view==="count-setup")countSetupView();else if(view==="diagnostic-solve")diagnosticSolve(focusId);else if(view==="diagnostic-result")diagnosticResult();else if(view==="solve")solve(focusId);else if(view==="result")result();else if(view==="mistakes")mistakes();else landing();
    if(reopen&&((view==="solve"&&session===reopen.owner)||(view==="diagnostic-solve"&&diag===reopen.owner))){
      const trigger=root.querySelector('[data-scratch-id="'+reopen.q.id+'"]');
      if(trigger)openScratch(reopen.q,reopen.owner,trigger,false);
    }
  }
  async function route(){
    stopTimer();
    if(closeScratch)closeScratch(false);
    if(closeFolder)closeFolder();
    renderStreak();
    const bank=["#practice","#mistakes"].includes(location.hash);
    root.hidden=!bank;document.body.classList.toggle("bank-open",bank);updateNav();
    if(!bank&&document.documentElement.dataset.bankStandalone==="true"){history.replaceState(null,"","#practice");return route();}
    if(!bank){const id=location.hash.slice(1);if(id)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:"instant",block:"start"}));return;}
    view=location.hash==="#mistakes"?"mistakes":"landing";render();scrollTop();await load();if(!root.hidden){render();focusHeading();}
  }
  document.querySelectorAll(".navigation a").forEach(a=>a.addEventListener("click",()=>{
    if(a.getAttribute("href")===location.hash&&["#practice","#mistakes"].includes(location.hash))route();
  }));
  window.addEventListener("hashchange",route);
  window.addEventListener("focus",renderStreak);
  window.addEventListener("storage",e=>{if(e.key===streakKey||e.key===null){streakDays=new Set();renderStreak();}if(e.key===bookmarkKey||e.key===folderKey||e.key===null){folders=readFolders();bookmarks=unionBookmarks(folders);if(!root.hidden)render();}});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){renderStreak();if(view==="solve"&&session?.timed&&!root.hidden){const q=findQuestion(session.ids[session.index]);if(q&&settleExpired(q))render("bankTimeExpired");}}});
  setInterval(()=>{if(!document.hidden)renderStreak();},60000);
  route();
})();
