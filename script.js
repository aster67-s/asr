
document.addEventListener("DOMContentLoaded", function () {

  // =========================
  // حاسبة الزوايا
  // =========================

  const angleButton = document.getElementById("calculateAngle");
  const angleType = document.getElementById("angleType");
  const knownAngle = document.getElementById("knownAngle");
  const angleResult = document.getElementById("angleResult");

  if (angleButton && angleType && knownAngle && angleResult) {
    angleButton.addEventListener("click", function () {
      const total = Number(angleType.value);
      const inputValue = knownAngle.value.trim();
      const known = Number(inputValue);

      if (
        inputValue === "" ||
        !Number.isFinite(known) ||
        known < 0 ||
        known > total
      ) {
        angleResult.textContent = "يرجى إدخال قياس زاوية صحيح.";
        return;
      }

      angleResult.textContent =
        "قياس الزاوية المجهولة = " + (total - known) + "°";
    });
  }

  // =========================
  // التفاعل مع رسومات الزوايا
  // =========================

  const demos = document.querySelectorAll(
    "#lessons .angle-demo"
  );

  demos.forEach(function (demo) {
    const info = demo.querySelector(".angle-info");
    const buttons = demo.querySelectorAll(".angle-select");

    if (!info || buttons.length === 0) return;

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        buttons.forEach(function (item) {
          item.classList.remove("active");
          item.setAttribute("aria-pressed", "false");
        });

        button.classList.add("active");
        if(button.dataset.pair){const selected=button.dataset.pair.split(",");demo.querySelectorAll(".parallel-angle").forEach(g=>g.classList.toggle("highlight",selected.includes(g.dataset.angle)));}
        button.setAttribute("aria-pressed", "true");

        info.textContent =
          button.dataset.info || "لا يوجد شرح مضاف لهذا القانون.";
      });
    });
  });

  // =========================
  // إظهار القوانين
  // =========================

  document.querySelectorAll("#lessons .law-toggle")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        const content = button.nextElementSibling;

        if (!content) return;

        const isHidden = content.hidden;
        content.hidden = !isHidden;

        button.setAttribute("aria-expanded", String(isHidden));

        button.textContent = isHidden
          ? "إخفاء القانون"
          : "اضغط لعرض القانون";
      });
    });

  // =========================
  // ASTER AI
  // =========================

  const assistantInput = document.getElementById("assistantInput");
  const assistantSend = document.getElementById("assistantSend");
  const assistantMessages = document.getElementById("assistantMessages");

  if (!assistantInput || !assistantSend || !assistantMessages) return;

  const assistantImage = document.getElementById("assistantImage");
  const assistantAttach = document.getElementById("assistantAttach");
  const imagePreview = document.getElementById("assistantImagePreview");
  const previewImg = document.getElementById("assistantPreviewImg");
  const removeImage = document.getElementById("assistantRemoveImage");
  const resetChat = document.getElementById("assistantReset");
  const inputStatus = document.getElementById("assistantInputStatus");
  const history = [];
  const legacyStorageKey="aster_ai_chat_v2";
  const storageKey="aster_ai_chats_v3";
  const newChatBtn=document.getElementById("assistantNewChat");
  const historyBtn=document.getElementById("assistantHistoryToggle");
  const historyPanel=document.getElementById("assistantChatHistory");
  const chatLayout=document.getElementById("assistantChatLayout");
  const closeHistory=document.getElementById("assistantHistoryClose");
  const historyBackdrop=document.getElementById("assistantHistoryBackdrop");
  const chatMain=document.getElementById("assistantChatMain");
  const mobileHistory=window.matchMedia("(max-width: 760px)");
  const historyList=document.getElementById("assistantHistoryList");
  const historyCount=document.getElementById("assistantHistoryCount");
  const chatTitle=document.getElementById("assistantChatTitle");
  const saveStatus=document.getElementById("assistantSaveStatus");
  let chats=[], activeId=null, activeTitle="", activeCreated=0, activeSaved=false;
  let storageReady=true;
  let pendingImage = null;
  let lastFailed = null;
  let preparingImage = false;
  let imageVersion = 0;
  let busy = false;

  const initialContent = assistantMessages.firstElementChild?.cloneNode(true);
  const apiUrl = "https://aster.charity009p.workers.dev";

  const health=document.getElementById("assistantHealth");
  async function checkHealth(){
    if(!health)return;
    if(window.ASTER_PREVIEW){health.textContent="معاينة خاصة";return;}
    try{
      const response=await fetch(apiUrl,{method:"GET",cache:"no-store",signal:AbortSignal.timeout(5000)});
      health.textContent=response.ok?"متصل":"غير متصل";health.dataset.ok=String(response.ok);
    }catch{health.textContent="غير متصل";health.dataset.ok="false";}
  }
  checkHealth();
  function updateControls() {
    assistantSend.disabled = busy || preparingImage || (!assistantInput.value.trim() && !pendingImage);
    if (assistantAttach) assistantAttach.disabled = busy || preparingImage;
    if (assistantImage) assistantImage.disabled = busy || preparingImage;
    if (removeImage) removeImage.disabled = busy;
    if (resetChat) resetChat.disabled = busy || preparingImage;
    if (newChatBtn) newChatBtn.disabled=busy||preparingImage;
    if (historyList) historyList.querySelectorAll("button").forEach(btn=>btn.disabled=busy||preparingImage);
    assistantSend.textContent = busy ? "جارٍ الإرسال…" : "إرسال ↑";
  }
  function showStatus(text) { if (inputStatus) inputStatus.textContent = text || ""; }
  function clearImage() {
    pendingImage = null;
    imageVersion++;
    preparingImage = false;
    if (assistantImage) assistantImage.value = "";
    if (previewImg) previewImg.removeAttribute("src");
    if (imagePreview) imagePreview.hidden = true;
    showStatus("");
    updateControls();
  }
  function showImage(image) {
    pendingImage = image;
    previewImg.src = "data:" + image.mimeType + ";base64," + image.data;
    imagePreview.hidden = false;
    updateControls();
  }
  async function prepareImage(file) {
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("يرجى إرفاق صورة بصيغة JPG أو PNG أو WebP.");
    if (file.size > 15 * 1024 * 1024) throw new Error("حجم الصورة كبير؛ الحد الأقصى ١٥ ميغابايت.");
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve,reject) => {img.onload = resolve; img.onerror = () => reject(new Error("تعذّر فتح الصورة.")); img.src = url;});
      // Preserve small originals, avoiding unnecessary lossy recompression.
      const maxSide=Math.max(img.naturalWidth,img.naturalHeight);
      if(maxSide<=1600&&file.size<=800000){
        const original=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=()=>reject(new Error("تعذّر تجهيز الصورة."));reader.readAsDataURL(file);});
        if(original&&original.length<=1800000)return {mimeType:file.type,data:original};
      }
      let scale = Math.min(1, 1600 / maxSide);
      const canvas = document.createElement("canvas");
      let encoded;
      for (let attempt = 0; attempt < 5; attempt++) {
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        encoded = canvas.toDataURL("image/jpeg", Math.max(0.66,0.84 - attempt * 0.05));
        const data = encoded.split(",")[1];
        if (data && data.length <= 1_800_000) return {mimeType: "image/jpeg", data};
        scale *= 0.82;
      }
      throw new Error("تعذّر ضغط الصورة. يمكن قص الجزء الخاص بالسؤال وإعادة المحاولة.");
    } finally { URL.revokeObjectURL(url); }
  }
  assistantAttach?.addEventListener("click", () => assistantImage.click());
  assistantImage?.addEventListener("change", async () => {
    const file = assistantImage.files[0];
    if (!file) return;
    const version = ++imageVersion;
    preparingImage = true; showStatus("جارٍ تجهيز الصورة…"); updateControls();
    try {
      const image = await prepareImage(file);
      if (version === imageVersion) { showImage(image); showStatus("الصورة جاهزة للإرسال."); }
    } catch (err) { if (version === imageVersion) showStatus(err.message); }
    finally { if (version === imageVersion) { preparingImage = false; updateControls(); } assistantImage.value = ""; }
  });
  removeImage?.addEventListener("click", clearImage);
  assistantInput.addEventListener("input", updateControls);
  resetChat?.addEventListener("click",()=>{if(!busy&&!preparingImage&&activeId)deleteConversation(activeId);});
  newChatBtn?.addEventListener("click",()=>{if(!busy&&!preparingImage)openConversation(null);});
  historyBtn?.addEventListener("click",()=>{const opening=historyPanel.hidden;setHistoryOpen(opening,true);if(opening)renderChatList();});
  closeHistory?.addEventListener("click",()=>setHistoryOpen(false,true));
  historyBackdrop?.addEventListener("click",()=>setHistoryOpen(false,true));
  mobileHistory.addEventListener?.("change",()=>{if(!historyPanel.hidden)setHistoryOpen(true);});
  document.addEventListener("keydown",event=>{
    if(historyPanel.hidden)return;
    if(event.key==="Escape"){event.preventDefault();setHistoryOpen(false,true);}
    if(event.key==="Tab"&&mobileHistory.matches){
      const controls=[...historyPanel.querySelectorAll("button:not(:disabled)")];
      if(!controls.length)return;
      const first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey&&(document.activeElement===first||!historyPanel.contains(document.activeElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||!historyPanel.contains(document.activeElement))){event.preventDefault();first.focus();}
    }
  });
  updateControls();

  const SVG_NS = "http://www.w3.org/2000/svg";

  // =========================
  // تعريب أسماء الرسومات
  // =========================

  function getArabicDiagramTitle(title, type, solidKind) {
    const names = {
      triangle: "مثلث",
      right_triangle: "مثلث قائم الزاوية",
      polygon: "مضلع هندسي",
      lines: "الزوايا والمستقيمات",
      square: "مربع",
      rectangle: "مستطيل",
      rhombus: "معين",
      trapezoid: "شبه منحرف",
      parallelogram: "متوازي الأضلاع",
      circle: "دائرة",
      sector: "قطاع دائري",
      line: "المستوى الإحداثي",
      coordinate_plane: "المستوى الإحداثي",
      cylinder: "أسطوانة",
      cube: "مكعب",
      cuboid: "متوازي المستطيلات",
      sphere: "كرة",
      cone: "مخروط",
      pyramid: "هرم",
      prism: "منشور",
      solid: "مجسم هندسي"
    };

    const solidNames = {
      cube: "مكعب",
      cuboid: "متوازي المستطيلات",
      cylinder: "أسطوانة",
      sphere: "كرة",
      cone: "مخروط",
      pyramid: "هرم",
      prism: "منشور"
    };

    const original = String(title || "").trim();

    // إذا كان العنوان عربيًا، نحتفظ به كما هو
    if (original && !/^[a-z_]+$/i.test(original)) {
      return original;
    }

    const key = original.toLowerCase();

    return names[key] ||
      names[type] ||
      solidNames[solidKind] ||
      "الرسم الهندسي التوضيحي";
  }

  // إنشاء عناصر SVG
  function createSVGElement(tag, attributes = {}) {
    const element = document.createElementNS(SVG_NS, tag);

    Object.entries(attributes).forEach(function ([key, value]) {
      element.setAttribute(key, String(value));
    });

    return element;
  }

  // إضافة نص للرسم
  function addSVGText(svg, text, x, y, className) {
    const element = createSVGElement("text", {
      x,
      y,
      class: className,
      "text-anchor": "middle",
      "dominant-baseline": "middle"
    });

    element.textContent = arabicMath(text).replace(/\bcm\b/gi,"سم").replace(/\bmm\b/gi,"مم").replace(/\bkm\b/gi,"كم").slice(0, 50);
    if (/^[−-]?[٠-٩]+(?:[.٫][٠-٩]+)?$/.test(element.textContent)) {element.style.direction="ltr";element.style.unicodeBidi="bidi-override";}
    svg.appendChild(element);

    return element;
  }

  // =========================
  // إنشاء مساحة الرسم
  // =========================

  function createDrawing(title, type, solidKind) {
    const drawing = document.createElement("div");
    drawing.className = "geometry-drawing";

    const heading = document.createElement("div");
    heading.className = "geo-label";

    heading.textContent = getArabicDiagramTitle(
      title,
      type,
      solidKind
    );

    drawing.appendChild(heading);

    const svg = createSVGElement("svg", {
      viewBox: "0 0 360 260",
      width: "100%",
      role: "img",
      "aria-label": "رسم هندسي توضيحي"
    });

    svg.dataset.geometryType=type;
    drawing.appendChild(svg);
    const note=document.createElement("div");
    note.className="geometry-caption";
    note.textContent="رسم توضيحي؛ اعتمد القياسات المكتوبة لا القياس من الشاشة.";
    drawing.appendChild(note);
    return { drawing, svg };
  }

  // التحقق من الأرقام
  function validNumber(value, min, max) {
    return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= min &&
      value <= max
    );
  }

  // التحقق من بيانات الرسم
  function validateDiagram(diagram) {
    if (!diagram || typeof diagram !== "object") return null;

    const allowedTypes = [
      "polygon",
      "lines",
      "circle",
      "coordinate_plane",
      "solid"
    ];

    if (!allowedTypes.includes(diagram.type)) return null;

    if (
      !Array.isArray(diagram.points) ||
      !Array.isArray(diagram.edges) ||
      !Array.isArray(diagram.angles)
    ) {
      return null;
    }

    if (diagram.points.length > 12 || diagram.edges.length > 32 || diagram.angles.length > 24) return null;
    const points = diagram.points;
    const names = new Set();

    for (const point of points) {
      if (
        !point ||
        typeof point.name !== "string" ||
        !point.name.trim() ||
        point.name.length > 8 ||
        !validNumber(point.x, 0, 100) ||
        !validNumber(point.y, 0, 100) ||
        names.has(point.name)
      ) {
        return null;
      }

      names.add(point.name);
    }

    if (
      diagram.type === "polygon" &&
      (points.length < 3 || points.length > 12)
    ) {
      return null;
    }

    if (diagram.type === "lines" && points.length < 2) return null;

    if (diagram.type === "circle") {
      if (
        !validNumber(diagram.centerX, 0, 100) ||
        !validNumber(diagram.centerY, 0, 100) ||
        !validNumber(diagram.radius, 1, 50) || !validNumber(diagram.startAngle,0,360) || !validNumber(diagram.endAngle,0,360)
      ) {
        return null;
      }
    }

    if (diagram.type === "coordinate_plane") {
      if (
        !validNumber(diagram.xMin, -100, 100) ||
        !validNumber(diagram.xMax, -100, 100) ||
        !validNumber(diagram.yMin, -100, 100) ||
        !validNumber(diagram.yMax, -100, 100) ||
        diagram.xMin >= diagram.xMax ||
        diagram.yMin >= diagram.yMax
      ) {
        return null;
      }
    }

    const edges = diagram.edges.filter(function (edge) {
      if (
        !edge ||
        typeof edge.from !== "string" ||
        typeof edge.to !== "string" ||
        typeof edge.label !== "string" ||
        edge.label.length > 50
      ) {
        return false;
      }

      if (
        diagram.type === "polygon" ||
        diagram.type === "lines" ||
        diagram.type === "coordinate_plane"
      ) {
        return edge.from !== edge.to && names.has(edge.from) && names.has(edge.to);
      }

      return true;
    });
    if (edges.length !== diagram.edges.length) return null;

    const angles = diagram.angles.filter(function (angle) {
      return (
        angle &&
        typeof angle.at === "string" &&
        names.has(angle.at) &&
        typeof angle.label === "string" &&
        angle.label.length <= 30
      );
    });
    if (angles.length !== diagram.angles.length) return null;

    if (diagram.rightAngleAt && !names.has(diagram.rightAngleAt)) return null;
    if (diagram.type === "polygon" && !isSimplePolygon(points)) return null;
    return {
      ...diagram,
      points,
      edges,
      angles,
      rightAngleAt: names.has(diagram.rightAngleAt)
        ? diagram.rightAngleAt
        : ""
    };
  }

  function isSimplePolygon(ps) {
    const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    const on=(a,b,c)=>Math.abs(cross(a,b,c))<1e-8 && c.x>=Math.min(a.x,b.x)-1e-8 && c.x<=Math.max(a.x,b.x)+1e-8 && c.y>=Math.min(a.y,b.y)-1e-8 && c.y<=Math.max(a.y,b.y)+1e-8;
    const intersects=(a,b,c,d)=>{const ab=[cross(a,b,c),cross(a,b,d)], cd=[cross(c,d,a),cross(c,d,b)];return (ab[0]*ab[1]<0&&cd[0]*cd[1]<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);};
    if(new Set(ps.map(p=>`${p.x},${p.y}`)).size!==ps.length)return false;
    let area=0;
    for(let i=0;i<ps.length;i++){const a=ps[i],b=ps[(i+1)%ps.length];area+=a.x*b.y-a.y*b.x;for(let j=i+2;j<ps.length;j++){if(i===0&&j===ps.length-1)continue;if(intersects(a,b,ps[j],ps[(j+1)%ps.length]))return false;}}
    return Math.abs(area)>1e-6;
  }
  function normalizeDigits(value){return String(value||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.');}
  function degreeLabel(label){const m=normalizeDigits(label).trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*(?:°|درجة)$/);return m?Number(m[1]):null;}
  function verifiedRight(at,a,b){if(!a||!b)return false;const u=[a.x-at.x,a.y-at.y],v=[b.x-at.x,b.y-at.y],n=Math.hypot(...u)*Math.hypot(...v);return n>0&&Math.abs((u[0]*v[0]+u[1]*v[1])/n)<0.02;}
  // Enrich only using explicit student-provided data.
  function prepareDiagram(d,question){
    if(!d||!Array.isArray(d.edges)||!Array.isArray(d.points))return d;
    const q=normalizeDigits(question), copy={...d,edges:[...d.edges]};
    if(copy.type==='circle'&&!copy.edges.some(e=>e.label)){
      const matches=[...q.matchAll(/نصف\s*قطر(?:ها|ه|\s+الدائرة)?\s*(?:يساوي|=|طوله)?\s*(\d+(?:\.\d+)?)\s*(سم|مم|كم|متر|م|cm|mm|km|m)(?![\u0621-\u064aA-Za-z])/g)];
      if(matches.length===1&&Number(matches[0][1])>0)copy.edges.push({from:'م',to:'نق',label:`${matches[0][1]} ${matches[0][2]}`,style:'solid'});
    }
    if(copy.type==='coordinate_plane'&&!copy.edges.length){
      const m=[...q.matchAll(/قطعة\s+(?:المستقيمة\s+)?([\u0621-\u064aA-Za-z])\s+([\u0621-\u064aA-Za-z])(?=\s|[.،؟!]|$)/g)];
      if(m.length===1&&m[0][1]!==m[0][2]&&m[0].slice(1,3).every(name=>copy.points.some(p=>p.name===name)))copy.edges.push({from:m[0][1],to:m[0][2],label:'',style:'solid'});
    }
    return copy;
  }
  // تحويل إحداثيات النقاط إلى مساحة SVG
  function mapPoints(points) {
    return points.map(function (point) {
      return {
        name: point.name,
        x: 80 + point.x * 2,
        y: 30 + (100 - point.y) * 2
      };
    });
  }

  // =========================
  // رسم علامة الزاوية القائمة
  // =========================

  function drawRightAngle(svg, point, previous, next) {
    const dx1 = previous.x - point.x;
    const dy1 = previous.y - point.y;

    const dx2 = next.x - point.x;
    const dy2 = next.y - point.y;

    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);

    if (len1 === 0 || len2 === 0) return;

    const size = 13;

    const ux = dx1 / len1;
    const uy = dy1 / len1;

    const vx = dx2 / len2;
    const vy = dy2 / len2;

    const x1 = point.x + ux * size;
    const y1 = point.y + uy * size;

    const x2 = x1 + vx * size;
    const y2 = y1 + vy * size;

    const x3 = point.x + vx * size;
    const y3 = point.y + vy * size;

    svg.appendChild(createSVGElement("polyline", {
      points: `${x1},${y1} ${x2},${y2} ${x3},${y3}`,
      fill: "none",
      stroke: "#f5c84b",
      "stroke-width": 2
    }));
  }

  // =========================
  // رسم المضلعات
  // =========================

  // Match right-triangle geometry to confirmed leg lengths when both are numeric.
  function preciseRightTriangle(diagram) {
    if (diagram.points.length!==3 || !diagram.rightAngleAt) return diagram.points;
    const vertex=diagram.points.find(p=>p.name===diagram.rightAngleAt);
    const others=diagram.points.filter(p=>p!==vertex);
    if (!vertex||others.length!==2) return diagram.points;
    const arabic="٠١٢٣٤٥٦٧٨٩",persian="۰۱۲۳۴۵۶۷۸۹";
    function numericLabel(label){
      const value=String(label||"").trim().replace(/[٠-٩]/g,d=>arabic.indexOf(d)).replace(/[۰-۹]/g,d=>persian.indexOf(d)).replace(/٫/g,".");
      const m=value.match(/^(\d+(?:\.\d+)?)\s*(سم|cm|م|m|مم|mm|كم|km)?$/i);
      return m&&Number(m[1])>0 ? {value:Number(m[1]),unit:(m[2]||"").toLowerCase().replace(/^cm$/,"سم").replace(/^mm$/,"مم").replace(/^m$/,"م").replace(/^km$/,"كم")} : null;
    }
    const lengths=others.map(p=>numericLabel(diagram.edges.find(e=>(e.from===vertex.name&&e.to===p.name)||(e.to===vertex.name&&e.from===p.name))?.label));
    const hyp=numericLabel(diagram.edges.find(e=>(e.from===others[0].name&&e.to===others[1].name)||(e.to===others[0].name&&e.from===others[1].name))?.label);
    if(lengths.every(Boolean)&&hyp&&[...lengths,hyp].every(c=>c.unit===hyp.unit)){
      const expected=Math.hypot(...lengths.map(c=>c.value));
      if(Math.abs(expected-hyp.value)>Math.max(0.01,expected*0.015))throw Error('contradictory right-triangle lengths');
    }
    let u=[others[0].x-vertex.x,others[0].y-vertex.y],v=[others[1].x-vertex.x,others[1].y-vertex.y];
    const lu=Math.hypot(...u),lv=Math.hypot(...v);
    if(!lu||!lv)return diagram.points;
    u=u.map(x=>x/lu);
    let perpendicular=[-u[1],u[0]];
    if(perpendicular[0]*v[0]+perpendicular[1]*v[1]<0)perpendicular=perpendicular.map(x=>-x);
    const useMeasurements=lengths.every(Boolean)&&lengths[0].unit===lengths[1].unit;
    const lens=useMeasurements?lengths.map(x=>x.value):[lu,lv];
    const scale=74/Math.max(...lens);
    const positions=[[0,0],[u[0]*lens[0]*scale,u[1]*lens[0]*scale],[perpendicular[0]*lens[1]*scale,perpendicular[1]*lens[1]*scale]];
    const allX=positions.map(p=>p[0]),allY=positions.map(p=>p[1]);
    const offsetX=50-(Math.min(...allX)+Math.max(...allX))/2,offsetY=50-(Math.min(...allY)+Math.max(...allY))/2;
    const map=new Map([[vertex.name,positions[0]],[others[0].name,positions[1]],[others[1].name,positions[2]]]);
    return diagram.points.map(p=>({...p,x:map.get(p.name)[0]+offsetX,y:map.get(p.name)[1]+offsetY}));
  }

  function renderPolygon(diagram) {
    const { drawing, svg } = createDrawing(diagram.shape || "الشكل الهندسي", diagram.type);
    const points = mapPoints(preciseRightTriangle(diagram));
    const pointMap = new Map(points.map(p => [p.name,p]));
    const center = {x: points.reduce((sum,p)=>sum+p.x,0)/points.length, y: points.reduce((sum,p)=>sum+p.y,0)/points.length};
    const isPolygon = diagram.type === "polygon";
    if (isPolygon) {
      svg.appendChild(createSVGElement("polygon", {
        points: points.map(p=>p.x+","+p.y).join(" "),
        fill:"rgba(245,200,75,0.10)", stroke:"#f5c84b", "stroke-width":2.5, "stroke-linejoin":"round"
      }));
    }
    for (const edge of diagram.edges) {
      const from = pointMap.get(edge.from), to = pointMap.get(edge.to);
      if (!from || !to || from === to) continue;
      const index1 = points.indexOf(from), index2 = points.indexOf(to);
      const side = isPolygon && (Math.abs(index1-index2)===1 || Math.abs(index1-index2)===points.length-1);
      if (!side || edge.style === "dashed") {
        svg.appendChild(createSVGElement("line", {
          x1:from.x,y1:from.y,x2:to.x,y2:to.y,stroke:"#f5c84b","stroke-width":2.5,
          ...(edge.style === "dashed" ? {"stroke-dasharray":"5 4"} : {})
        }));
      }
      if (edge.label) {
        const mx=(from.x+to.x)/2, my=(from.y+to.y)/2;
        let nx=to.y-from.y, ny=from.x-to.x, len=Math.hypot(nx,ny)||1;
        nx/=len; ny/=len;
        if ((mx-center.x)*nx+(my-center.y)*ny<0) {nx=-nx;ny=-ny;}
        addSVGText(svg,edge.label,mx+nx*16,my+ny*16,"geometry-edge-label");
      }
    }
    function findNeighbors(point, angle) {
      const explicit = [pointMap.get(angle?.from),pointMap.get(angle?.to)];
      if (explicit.every(Boolean)) return explicit;
      if (isPolygon) {
        const i=points.indexOf(point); return [points[(i-1+points.length)%points.length],points[(i+1)%points.length]];
      }
      const incident=[...new Set(diagram.edges.filter(e=>e.from===point.name || e.to===point.name).map(e=>pointMap.get(e.from===point.name?e.to:e.from)).filter(Boolean))];
      return incident.length===2 ? incident : [];
    }
    for (const angle of diagram.angles) {
      const at=pointMap.get(angle.at); if (!at) continue;
      const [prev,next]=findNeighbors(at,angle);
      if (!prev || !next || prev===next) throw Error("angle rays ambiguous");
      const a=Math.atan2(prev.y-at.y,prev.x-at.x), b=Math.atan2(next.y-at.y,next.x-at.x);
      let delta=((b-a+Math.PI*3)%(Math.PI*2))-Math.PI;
      const given=degreeLabel(angle.label);
      if(given!==null){if(given<=0||given>=360)throw Error("unsupported angle");if(given>180)delta-=Math.sign(delta||1)*2*Math.PI;if(Math.abs(Math.abs(delta)*180/Math.PI-given)>4)throw Error("angle label disagrees with geometry");}
      const radius=Math.min(25,Math.hypot(prev.x-at.x,prev.y-at.y)/3,Math.hypot(next.x-at.x,next.y-at.y)/3);
      if (!radius) continue;
      if (at.name === diagram.rightAngleAt) {if(!verifiedRight(at,prev,next))throw Error("not perpendicular");drawRightAngle(svg,at,prev,next);}
      else svg.appendChild(createSVGElement("path",{
        d:"M "+(at.x+radius*Math.cos(a))+" "+(at.y+radius*Math.sin(a))+" A "+radius+" "+radius+" 0 "+(Math.abs(delta)>Math.PI?1:0)+" "+(delta>=0?1:0)+" "+(at.x+radius*Math.cos(a+delta))+" "+(at.y+radius*Math.sin(a+delta)),
        fill:"none",stroke:"#f5c84b","stroke-width":1.8
      }));
      if (angle.label) addSVGText(svg,angle.label,at.x+(radius+14)*Math.cos(a+delta/2),at.y+(radius+14)*Math.sin(a+delta/2),"geometry-angle-label");
    }
    if (diagram.rightAngleAt && !diagram.angles.some(a=>a.at===diagram.rightAngleAt)) {
      const at=pointMap.get(diagram.rightAngleAt);
      if(at){const [prev,next]=findNeighbors(at);if(!verifiedRight(at,prev,next))throw Error("right angle rays missing or not perpendicular");drawRightAngle(svg,at,prev,next);}
    }
    for (const point of points) {
      svg.appendChild(createSVGElement("circle",{cx:point.x,cy:point.y,r:3,fill:"#f5c84b"}));
      const dx=point.x-center.x, dy=point.y-center.y, d=Math.hypot(dx,dy);
      addSVGText(svg,point.name,point.x+(d?dx/d*14:12),point.y+(d?dy/d*14:-12),"geometry-point-label");
    }
    return drawing;
  }

  // =========================
  // رسم الدوائر والقطاعات
  // =========================

  function renderCircle(diagram) {
    const { drawing, svg } = createDrawing(
      diagram.shape || (Math.abs(diagram.endAngle-diagram.startAngle)%360!==0?"قطاع دائري":"الدائرة"),
      diagram.type
    );

    const radius = Math.min(Math.max(diagram.radius * 2.2, 60), 93);
    const cx = Math.max(radius + 18, Math.min(342 - radius, 80 + diagram.centerX * 2));
    const cy = Math.max(radius + 18, Math.min(242 - radius, 30 + (100 - diagram.centerY) * 2));

    svg.appendChild(createSVGElement("circle", {
      cx,
      cy,
      r: radius,
      fill: "rgba(245,200,75,0.08)",
      stroke: "#f5c84b",
      "stroke-width": 3
    }));

    // رسم نصف القطر
    const rawSweep=diagram.endAngle-diagram.startAngle;
    const sectorNamed=/قطاع|sector/i.test(diagram.shape||"");
    if(sectorNamed&&rawSweep===0)throw Error("ambiguous zero sector");
    const start = diagram.startAngle * Math.PI / 180;
    const end = diagram.endAngle * Math.PI / 180;

    const x1 = cx + radius * Math.cos(start);
    const y1 = cy - radius * Math.sin(start);

    svg.appendChild(createSVGElement("line", {
      x1: cx,
      y1: cy,
      x2: x1,
      y2: y1,
      stroke: "#f5c84b",
      "stroke-width": 2
    }));

    svg.appendChild(createSVGElement("circle", {
      cx,
      cy,
      r: 4,
      fill: "#f5c84b"
    }));

    addSVGText(
      svg,
      "م",
      cx - 12,
      cy + 16,
      "geometry-point-label"
    );

    const radiusEdge=diagram.edges.find(e=>/^(م|نق|center|centre)$/i.test(e.from)||/^(م|نق|center|centre)$/i.test(e.to)||/نصف قطر|نق/.test(e.label));
    if(radiusEdge?.label){
      addSVGText(
        svg,
        radiusEdge.label,
        (cx + x1) / 2 + 8,
        (cy + y1) / 2 - 12,
        "geometry-edge-label"
      );
    }

    // رسم القوس عند طلب قطاع
    if (
      diagram.type === "circle" &&
      Math.abs(diagram.startAngle - diagram.endAngle) % 360 !== 0
    ) {
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy - radius * Math.sin(end);

      const sweep = ((end - start) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const largeArc = sweep > Math.PI ? 1 : 0;

      const path = createSVGElement("path", {
        d: `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 0 ${x2} ${y2} Z`,
        fill: "rgba(245,200,75,0.20)",
        stroke: "#f5c84b",
        "stroke-width": 2
      });

      svg.insertBefore(path, svg.firstChild);
      const mid = start + sweep/2;
      addSVGText(svg, +(sweep*180/Math.PI).toFixed(2) + "°", cx+radius*0.48*Math.cos(mid), cy-radius*0.48*Math.sin(mid), "geometry-angle-label");
    }

    if(Math.abs(rawSweep)===360){addSVGText(svg,"٣٦٠°",cx,cy-radius*0.48,"geometry-angle-label");}
    return drawing;
  }

  // =========================
  // رسم المستوى الإحداثي
  // =========================

  function renderCoordinatePlane(diagram) {
    const { drawing, svg } = createDrawing(
      diagram.shape || "المستوى الإحداثي",
      diagram.type
    );

    const xRange=diagram.xMax-diagram.xMin, yRange=diagram.yMax-diagram.yMin;
    const scale=Math.min(270/xRange,190/yRange);
    const left=180-xRange*scale/2, right=180+xRange*scale/2;
    const top=125-yRange*scale/2, bottom=125+yRange*scale/2;
    const mapX=x=>left+(x-diagram.xMin)*scale, mapY=y=>bottom-(y-diagram.yMin)*scale;
    const axisX=mapX(Math.max(diagram.xMin,Math.min(diagram.xMax,0)));
    const axisY=mapY(Math.max(diagram.yMin,Math.min(diagram.yMax,0)));
    const tickStep=range=>{const rough=range/7,power=10**Math.floor(Math.log10(rough)),v=rough/power;return (v<=1?1:v<=2?2:v<=5?5:10)*power;};
    for(let x=Math.ceil(diagram.xMin/tickStep(xRange))*tickStep(xRange),i=0;x<=diagram.xMax+1e-8&&i<30;x+=tickStep(xRange),i++){
      const px=mapX(x);
      svg.appendChild(createSVGElement("line",{x1:px,y1:top,x2:px,y2:bottom,stroke:"rgba(255,255,255,0.13)","stroke-width":1}));
      if(Math.abs(x)>1e-8)addSVGText(svg,+x.toFixed(2),px,axisY+12,"geometry-angle-label");
    }
    for(let y=Math.ceil(diagram.yMin/tickStep(yRange))*tickStep(yRange),i=0;y<=diagram.yMax+1e-8&&i<30;y+=tickStep(yRange),i++){
      const py=mapY(y);
      svg.appendChild(createSVGElement("line",{x1:left,y1:py,x2:right,y2:py,stroke:"rgba(255,255,255,0.13)","stroke-width":1}));
      if(Math.abs(y)>1e-8)addSVGText(svg,+y.toFixed(2),axisX-12,py,"geometry-angle-label");
    }
    if(diagram.yMin<=0&&diagram.yMax>=0) svg.appendChild(createSVGElement("line",{x1:left,y1:axisY,x2:right,y2:axisY,stroke:"#f5c84b","stroke-width":2}));
    if(diagram.xMin<=0&&diagram.xMax>=0) svg.appendChild(createSVGElement("line",{x1:axisX,y1:bottom,x2:axisX,y2:top,stroke:"#f5c84b","stroke-width":2}));
    addSVGText(svg,"س",Math.min(348,right+12),axisY,"geometry-point-label");
    addSVGText(svg,"ص",axisX,Math.max(9,top-12),"geometry-point-label");
    const mapped = diagram.points.map(function (point) {
      return {
        name: point.name + " (" + +(diagram.xMin + (point.x/100)*xRange).toFixed(2) + "، " + +(diagram.yMin + (point.y/100)*yRange).toFixed(2) + ")",
        id: point.name,
        x: mapX(diagram.xMin + (point.x / 100) * xRange),
        y: mapY(diagram.yMin + (point.y / 100) * yRange)
      };
    });

    const pointMap = new Map();

    mapped.forEach(p => pointMap.set(p.id, p));

    // رسم المستقيمات
    diagram.edges.forEach(function (edge) {
      const from = pointMap.get(edge.from);
      const to = pointMap.get(edge.to);

      if (!from || !to) return;

      svg.appendChild(createSVGElement("line", {
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        stroke: "#f5c84b",
        "stroke-width": 2.5
      }));

      if (edge.label) {
        addSVGText(
          svg,
          edge.label,
          (from.x + to.x) / 2,
          (from.y + to.y) / 2 - 12,
          "geometry-edge-label"
        );
      }
    });

    mapped.forEach(function (point) {
      svg.appendChild(createSVGElement("circle", {
        cx: point.x,
        cy: point.y,
        r: 5,
        fill: "#f5c84b"
      }));

      const label = addSVGText(
        svg,
        point.name,
        point.x + 12,
        point.y - 13,
        "geometry-point-label"
      );
      label.style.direction="ltr";
      label.style.unicodeBidi="bidi-override";
    });

    return drawing;
  }

  // =========================
  // رسم المجسمات
  // =========================

  function renderSolid(diagram) {
    const { drawing, svg } = createDrawing(
      diagram.shape || "المجسم الهندسي",
      diagram.type,
      diagram.solidKind
    );

    const gold = "#f5c84b";
    const fill = "rgba(245,200,75,0.10)";

    function line(x1, y1, x2, y2, dashed = false) {
      const element = createSVGElement("line", {
        x1,
        y1,
        x2,
        y2,
        stroke: gold,
        "stroke-width": 2.5
      });

      if (dashed) {
        element.setAttribute("stroke-dasharray", "5 5");
      }

      svg.appendChild(element);
    }

    function ellipse(cx, cy, rx, ry, dashed = false) {
      const element = createSVGElement("ellipse", {
        cx,
        cy,
        rx,
        ry,
        fill: dashed ? "none" : fill,
        stroke: gold,
        "stroke-width": 2.5
      });

      if (dashed) {
        element.setAttribute("stroke-dasharray", "5 5");
      }

      svg.appendChild(element);
    }

    const kind = diagram.solidKind;

    if (kind === "cube" || kind === "cuboid") {
      const width = kind === "cube" ? 105 : 130;
      const height = kind === "cube" ? 105 : 85;

      const A = [90, 85];
      const B = [90 + width, 85];
      const C = [90 + width, 85 + height];
      const D = [90, 85 + height];

      const offset = 45;

      const E = [A[0] + offset, A[1] - offset];
      const F = [B[0] + offset, B[1] - offset];
      const G = [C[0] + offset, C[1] - offset];
      const H = [D[0] + offset, D[1] - offset];

      const faces = [
        [A, B, C, D],
        [A, E, F, B],
        [B, F, G, C]
      ];

      faces.forEach(function (face) {
        svg.appendChild(createSVGElement("polygon", {
          points: face.map(p => p.join(",")).join(" "),
          fill,
          stroke: gold,
          "stroke-width": 2
        }));
      });

      line(A[0], A[1], E[0], E[1]);
      line(B[0], B[1], F[0], F[1]);
      line(C[0], C[1], G[0], G[1]);
      line(D[0], D[1], H[0], H[1]);
      line(E[0], E[1], F[0], F[1]);
      line(F[0], F[1], G[0], G[1]);
      line(G[0], G[1], H[0], H[1], true);
      line(H[0], H[1], E[0], E[1], true);

    } else if (kind === "cylinder") {
      svg.appendChild(createSVGElement("rect", {
        x: 100,
        y: 65,
        width: 160,
        height: 125,
        fill,
        stroke: "none"
      }));

      line(100, 125, 100, 190);
      line(260, 125, 260, 190);

      ellipse(180, 65, 80, 25);
      ellipse(180, 190, 80, 25);

      svg.appendChild(createSVGElement("path", {
        d: "M 100 190 A 80 25 0 0 0 260 190",
        fill: "none",
        stroke: gold,
        "stroke-width": 2.5
      }));

    } else if (kind === "sphere") {
      svg.appendChild(createSVGElement("circle", {
        cx: 180,
        cy: 130,
        r: 80,
        fill,
        stroke: gold,
        "stroke-width": 2.5
      }));

      ellipse(180, 130, 80, 27);
      ellipse(180, 130, 27, 80);

    } else if (kind === "cone") {
      line(180, 45, 95, 195);
      line(180, 45, 265, 195);

      svg.appendChild(createSVGElement("path", {
        d: "M 95 195 A 85 25 0 0 0 265 195",
        fill,
        stroke: gold,
        "stroke-width": 2.5
      }));

      svg.appendChild(createSVGElement("path", {
        d: "M 95 195 A 85 25 0 0 1 265 195",
        fill: "none",
        stroke: gold,
        "stroke-width": 2,
        "stroke-dasharray": "5 5"
      }));

    } else if (kind === "pyramid") {
      const top = [180, 35];
      const a = [75, 190];
      const b = [180, 225];
      const c = [285, 190];
      const d = [180, 155];

      line(top[0], top[1], a[0], a[1]);
      line(top[0], top[1], b[0], b[1]);
      line(top[0], top[1], c[0], c[1]);
      line(top[0], top[1], d[0], d[1]);

      line(a[0], a[1], b[0], b[1]);
      line(b[0], b[1], c[0], c[1]);
      line(c[0], c[1], d[0], d[1]);
      line(d[0], d[1], a[0], a[1], true);

    } else if (kind === "prism") {
      const a = [90, 100];
      const b = [160, 55];
      const c = [230, 100];

      const offset = 65;

      const a2 = [a[0] + offset, a[1] + 65];
      const b2 = [b[0] + offset, b[1] + 65];
      const c2 = [c[0] + offset, c[1] + 65];

      line(a[0], a[1], b[0], b[1]);
      line(b[0], b[1], c[0], c[1]);
      line(c[0], c[1], a[0], a[1]);

      line(a2[0], a2[1], b2[0], b2[1]);
      line(b2[0], b2[1], c2[0], c2[1]);
      line(c2[0], c2[1], a2[0], a2[1]);

      line(a[0], a[1], a2[0], a2[1]);
      line(b[0], b[1], b2[0], b2[1]);
      line(c[0], c[1], c2[0], c2[1]);
    }

    // تسميات أبعاد المجسم
    diagram.edges.forEach(function (edge, index) {
      if (!edge.label) return;

      addSVGText(
        svg,
        edge.label,
        180,
        238 - index * 17,
        "geometry-edge-label"
      );
    });

    return drawing;
  }

  function layoutGeometryLabels(svg){
    if(!svg||!svg.isConnected)return;
    const labels=[...svg.querySelectorAll('text')],occupied=[];
    const collision=(a,b)=>a.x<b.x+b.width+3&&a.x+a.width+3>b.x&&a.y<b.y+b.height+3&&a.y+a.height+3>b.y;
    const within=b=>b.x>=3&&b.y>=3&&b.x+b.width<=357&&b.y+b.height<=257;
    const points=[...svg.querySelectorAll('circle')].filter(c=>Number(c.getAttribute('r'))<=5).map(c=>{const x=+c.getAttribute('cx'),y=+c.getAttribute('cy'),r=+c.getAttribute('r');return{x:x-r,y:y-r,width:2*r,height:2*r};});
    occupied.push(...points);
    const axes=svg.dataset.geometryType==='coordinate_plane';
    const fixed=labels.filter(e=>axes&&e.classList.contains('geometry-angle-label'));
    occupied.push(...fixed.map(e=>e.getBBox()));
    let unresolved=false;
    for(const t of labels.filter(e=>!fixed.includes(e))){const x=+t.getAttribute('x'),y=+t.getAttribute('y');let best=null;
      for(const dist of [0,8,14,22,30]){const opts=dist===0?[[0,0]]:[[0,-dist],[0,dist],[-dist,0],[dist,0],[-dist,-dist],[dist,-dist],[-dist,dist],[dist,dist]];for(const[dx,dy]of opts){t.setAttribute('x',x+dx);t.setAttribute('y',y+dy);const b=t.getBBox();if(within(b)&&!occupied.some(a=>collision(a,b))){best={dx,dy,b};break;}}if(best)break;}
      if(best){occupied.push(best.b);if(Math.hypot(best.dx,best.dy)>12){const leader=createSVGElement('line',{x1:x,y1:y,x2:x+best.dx*0.75,y2:y+best.dy*0.75,stroke:'currentColor','stroke-width':0.6,'stroke-dasharray':'2 2',opacity:0.65,'aria-hidden':'true'});svg.insertBefore(leader,t);}}
      else {t.setAttribute('x',x);t.setAttribute('y',y);occupied.push(t.getBBox());unresolved=true;}
    }
    if(unresolved){const note=svg.parentElement.querySelector('.geometry-caption');if(note)note.textContent+=' قد تتقارب التسميات في هذا الرسم.';}
  }
  // =========================
  // اختيار نوع الرسم المناسب
  // =========================

  function renderDiagram(diagram) {
    const valid = validateDiagram(diagram);

    if (!valid) return null;

    try {
      switch (valid.type) {
        case "polygon":
        case "lines":
          return renderPolygon(valid);

        case "circle":
          return renderCircle(valid);

        case "coordinate_plane":
          return renderCoordinatePlane(valid);

        case "solid":
          return renderSolid(valid);

        default:
          return null;
      }
    } catch (error) {
      console.error("ASTER drawing error:", error);
      return null;
    }
  }

  // =========================
  // تنسيق المعادلات البسيطة
  // =========================

  function arabicMath(text) {return String(text).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[Number(d)]).replace(/π/g,"ط");}

  function formatMathText(text) {
    return arabicMath(String(text).replace(/\$\$/g,"").replace(/\$([^$]+)\$/g,"$1")
      .replace(/\^2\b/g,"²").replace(/\^3\b/g,"³")
      .replace(/\\sqrt\{([^}]+)\}/g,"√($1)").replace(/\\sqrt\(([^)]+)\)/g,"√($1)")
      .replace(/\*\*([^*]+)\*\*/g,"$1"));
  }

  function addAssistantMessage(text, type, diagram = null, image = null, options = {}) {
    const message = document.createElement("div");
    message.className = "assistant-message " + type;
    if (image) {
      const thumbnail=document.createElement("img");
      thumbnail.className="assistant-sent-image"; thumbnail.alt="صورة المسألة المرفقة";
      thumbnail.src="data:"+image.mimeType+";base64,"+image.data;
      message.appendChild(thumbnail);
    }
    const content = document.createElement("div");
    content.className = "assistant-text";
    const formatted=formatMathText(text);
    if (type==="bot-message") {
      formatted.split("\n").forEach((line,index)=>{
        if(index)content.appendChild(document.createTextNode("\n"));
        const node=document.createElement(/^(المعطيات|المطلوب|الفكرة|الحل خطوة بخطوة|الحل|الإجابة|الجواب)\s*[:：]/.test(line.trim())?"strong":"span");
        node.textContent=line;
        content.appendChild(node);
      });
    } else content.textContent=formatted;
    message.appendChild(content);
    if(type==="bot-message"&&diagram&&diagram.type!=="none"){const drawing=renderDiagram(diagram);if(drawing)message.appendChild(drawing);else{const hint=document.createElement("p");hint.className="drawing-note";hint.textContent="تعذّر التحقق من الرسم الهندسي؛ يرجى الرجوع إلى المعطيات المكتوبة.";message.appendChild(hint);}}
    if(options.retry){
      const btn=document.createElement("button");btn.type="button";btn.className="assistant-tool";
      btn.textContent="إعادة المحاولة";btn.addEventListener("click",()=>{if(!busy&&lastFailed===options.retry){message.remove();sendAssistantMessage(options.retry);}});message.appendChild(btn);
    }
    assistantMessages.appendChild(message);
    layoutGeometryLabels(message.querySelector(".geometry-drawing svg"));
    assistantMessages.scrollTop=assistantMessages.scrollHeight;
    return message;
  }

  // Save completed text exchanges locally. Keep photos in memory only.
  function cleanMessages(items){
    return Array.isArray(items)?items.filter(m=>m&&["model","user"].includes(m.role)&&typeof m.content==="string").map(m=>({role:m.role,content:m.content.slice(0,4000),...(m.role==="model"&&m.diagram?{diagram:m.diagram}:{})})):[];
  }
  function titleFor(items){const text=items.find(m=>m.role==="user")?.content||"محادثة هندسية";return text.replace(/\s+/g," ").trim().slice(0,70)||"محادثة هندسية";}
  function chatId(){return typeof crypto.randomUUID==="function"?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);}
  function readChatStore(){
    const raw=localStorage.getItem(storageKey);
    if(!raw)return {activeId:null,chats:[]};
    const parsed=JSON.parse(raw);
    if(!parsed||!Array.isArray(parsed.chats))throw new Error("Invalid chat store");
    return {activeId:typeof parsed.activeId==="string"?parsed.activeId:null,chats:parsed.chats.filter(c=>c&&typeof c.id==="string"&&typeof c.title==="string"&&Array.isArray(c.messages)).map(c=>({...c,messages:cleanMessages(c.messages)}))};
  }
  function notifySave(text){if(saveStatus)saveStatus.textContent=text||"";}
  function persist(store){
    try{readChatStore();localStorage.setItem(storageKey,JSON.stringify(store));storageReady=true;notifySave("");return true;}
    catch{storageReady=false;notifySave("تعذّر الحفظ في المتصفح. قد تكون مساحة التخزين ممتلئة أو غير متاحة.");return false;}
  }
  function setHistoryOpen(open,focus=false){
    if(historyPanel)historyPanel.hidden=!open;
    if(chatLayout)chatLayout.classList.toggle("history-open",open);
    if(historyBtn)historyBtn.setAttribute("aria-expanded",String(open));
    if(historyBackdrop)historyBackdrop.hidden=!(open&&mobileHistory.matches);
    if(chatMain)chatMain.inert=!!(open&&mobileHistory.matches);
    if(historyPanel){if(open&&mobileHistory.matches){historyPanel.setAttribute("role","dialog");historyPanel.setAttribute("aria-modal","true");}else{historyPanel.removeAttribute("role");historyPanel.removeAttribute("aria-modal");}}
    if(focus){if(open)closeHistory?.focus();else historyBtn?.focus();}
  }
  function renderChatList(){
    if(!historyList)return;
    historyCount.textContent=arabicMath(chats.length);
    historyList.replaceChildren();
    if(!chats.length){const empty=document.createElement("div");empty.className="assistant-history-empty";empty.textContent="لا توجد محادثات محفوظة بعد.";historyList.append(empty);return;}
    for(const c of [...chats].sort((a,b)=>b.updated-a.updated)){
      const row=document.createElement("div");row.className="assistant-history-row"+(c.id===activeId?" is-current":"");
      const open=document.createElement("button");open.type="button";open.className="assistant-history-open";open.setAttribute("aria-label","فتح محادثة: "+c.title);if(c.id===activeId)open.setAttribute("aria-current","true");
      const title=document.createElement("strong");title.textContent=c.title;const date=document.createElement("small");date.textContent=new Date(c.updated||c.created||Date.now()).toLocaleDateString("ar-SA",{calendar:"gregory",day:"numeric",month:"short",year:"numeric"})+(c.id===activeId?" · المحادثة الحالية":"");
      open.append(title,date);open.onclick=()=>{if(!busy&&!preparingImage)openConversation(c.id);};
      const del=document.createElement("button");del.type="button";del.className="assistant-tool assistant-delete-chat";del.textContent="حذف";del.setAttribute("aria-label","حذف محادثة: "+c.title);del.onclick=()=>{if(!busy&&!preparingImage)deleteConversation(c.id);};
      open.disabled=del.disabled=busy||preparingImage;row.append(open,del);historyList.append(row);
    }
  }
  function refreshChatTitle(){if(chatTitle)chatTitle.textContent=activeTitle||"محادثة جديدة";}
  function openConversation(id,record=true){
    if(busy||preparingImage)return;
    if(record&&storageReady){try{chats=readChatStore().chats;}catch{storageReady=false;}}
    const target=chats.find(c=>c.id===id)||null;
    activeId=target?.id||null;activeTitle=target?.title||"";activeCreated=target?.created||0;activeSaved=!!target;
    history.splice(0,history.length,...(target?cleanMessages(target.messages):[]));
    lastFailed=null;assistantInput.value="";clearImage();
    assistantMessages.replaceChildren(...(!history.length&&initialContent?[initialContent.cloneNode(true)]:[]));
    for(const m of history)addAssistantMessage(m.content,m.role==="model"?"bot-message":"user-message",m.role==="model"?m.diagram:null);
    refreshChatTitle();renderChatList();setHistoryOpen(false);
    if(record&&storageReady)persist({activeId,chats});
    if(record)assistantInput.focus();
  }
  function deleteConversation(id){
    if(!id||busy||preparingImage)return;
    const target=chats.find(c=>c.id===id);
    if(!target)return;
    if(!window.confirm("حذف هذه المحادثة نهائيًا من هذا الجهاز؟"))return;
    let latest;
    try{latest=readChatStore().chats;}catch{notifySave("تعذّر الوصول إلى السجل؛ لم يتم حذف المحادثة.");return;}
    const remaining=latest.filter(c=>c.id!==id);
    const nextActive=activeId===id?null:activeId;
    if(!persist({activeId:nextActive,chats:remaining}))return;
    chats=remaining;
    if(activeId===id)openConversation(null,false);else renderChatList();
  }
  function restoreChats(){
    try{
      const existing=localStorage.getItem(storageKey);
      const state=readChatStore();chats=state.chats;
      if(!existing){
        const old=cleanMessages(JSON.parse(localStorage.getItem(legacyStorageKey)||"[]"));
        if(old.length){const id=chatId(),now=Date.now();chats=[{id,title:titleFor(old),created:now,updated:now,messages:old}];state.activeId=id;
          if(persist({activeId:id,chats})){try{localStorage.removeItem(legacyStorageKey);}catch{}}}
      }
      openConversation(state.activeId,false);
    }catch{storageReady=false;notifySave("تعذّر فتح المحادثات المحفوظة في هذا المتصفح.");renderChatList();}
  }
  function remember(user,response,diagram){
    if(user.image)history.forEach(item=>delete item.image);
    history.push(user,{role:"model",content:response.slice(0,4000),diagram});
    if(!activeId){activeId=chatId();activeCreated=Date.now();activeTitle=titleFor(history);activeSaved=false;}
    let latest=chats;try{if(storageReady)latest=readChatStore().chats;}catch{storageReady=false;}
    // Another tab may have deleted the open conversation. Never recreate that deleted ID.
    if(activeSaved&&!latest.some(c=>c.id===activeId)&&storageReady){chats=latest;activeSaved=false;activeId=null;activeTitle="";history.length=0;notifySave("حُذفت هذه المحادثة في نافذة أخرى؛ لم تُحفظ الإجابة الجديدة.");refreshChatTitle();renderChatList();return;}
    const entry={id:activeId,title:activeTitle,created:activeCreated,updated:Date.now(),messages:cleanMessages(history)};
    chats=[entry,...latest.filter(c=>c.id!==activeId)];
    activeSaved=persist({activeId,chats});refreshChatTitle();renderChatList();
  }
  async function readProgressiveReply(response,onText){
    const reader=response.body?.getReader();
    if(!reader)throw new Error("تعذّر قراءة الرد. يمكن إعادة المحاولة.");
    const decoder=new TextDecoder();let buffer="",final=null;
    const parseLine=line=>{
      if(!line.trim())return;
      let event;try{event=JSON.parse(line);}catch{throw new Error("وصل رد غير مكتمل. يمكن إعادة المحاولة.");}
      if(event.type==="text"&&typeof event.text==="string"&&!final)onText(event.text);
      else if(event.type==="final"&&typeof event.answer==="string")final=event;
      else if(event.type==="error")throw new Error(typeof event.error==="string"?event.error:"انقطع الرد قبل اكتماله.");
    };
    try{while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});if(buffer.length>190000)throw new Error("الرد أكبر من المسموح.");let i;while((i=buffer.indexOf("\n"))>=0){parseLine(buffer.slice(0,i));buffer=buffer.slice(i+1);}}
      buffer+=decoder.decode();if(buffer.trim())parseLine(buffer);
      if(!final)throw new Error("انقطع الرد قبل اكتماله. يمكن إعادة المحاولة.");
      return final;
    }finally{try{await reader.cancel();}catch{}try{reader.releaseLock();}catch{}}
  }
  async function sendAssistantMessage(retry=null) {
    const message=retry?retry.content:assistantInput.value.trim();
    const image=retry?retry.image:pendingImage;
    if(busy||preparingImage||(!message&&!image))return;
    const user={role:"user",content:message||"اقرأ المسألة الهندسية في هذه الصورة واشرحها.",...(image?{image}: {})};
    if(!retry)addAssistantMessage(user.content,"user-message",null,image);
    lastFailed=null;assistantInput.value="";busy=true;clearImage();updateControls();
    const loading=document.createElement("div");loading.className="assistant-message bot-message";const loadingText=document.createElement("span");loadingText.setAttribute("role","status");loadingText.textContent=image?"آستر يقرأ الصورة…":"آستر يراجع المسألة…";loading.appendChild(loadingText);assistantMessages.appendChild(loading);assistantMessages.scrollTop=assistantMessages.scrollHeight;
    let cancelled=false,progressText="";
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),90000);
    const delayed=setTimeout(()=>{if(!progressText)loadingText.textContent="آستر يجهّز الشرح…";},8000);
    const cancel=document.createElement("button");cancel.type="button";cancel.className="assistant-tool";cancel.textContent="إلغاء الانتظار";cancel.addEventListener("click",()=>{cancelled=true;abort.abort();});loading.appendChild(document.createElement("br"));loading.appendChild(cancel);
    try{
      const outgoingHistory=history.slice(-12).map(item=>({role:item.role,content:item.content,...(!image&&item.image?{image:item.image}:{})}));
      if(window.ASTER_PREVIEW) throw new Error("هذه معاينة خاصة؛ المساعد غير متصل بالخدمة.");
      const response=await fetch(apiUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:user.content,history:outgoingHistory,progressive:true,...(image?{image}:{})}),signal:abort.signal});
      let data=null;
      if(response.ok&&response.headers.get("content-type")?.includes("application/x-ndjson")){
        data=await readProgressiveReply(response,chunk=>{
          progressText+=chunk;
          loadingText.textContent=formatMathText(progressText);
          assistantMessages.scrollTop=assistantMessages.scrollHeight;
        });
      }else{try{data=await response.json();}catch{}}
      if(!response.ok){
        const c=data?.code;
        let message="تعذّر الحصول على رد. يمكن إعادة المحاولة.";
        if(response.status===429)message="وصلت الخدمة للحد المؤقت للرسائل. يمكن المحاولة لاحقًا.";
        else if(response.status===413)message="الصورة أو الطلب أكبر من المسموح. يمكن قص جزء السؤال وإعادة المحاولة.";
        else if(response.status===400)message=c==="INVALID_IMAGE"?"الصورة غير صالحة. يمكن اختيار صورة أخرى.":(typeof data?.error==="string"?data.error:"تعذّر إرسال السؤال.");
        else if(response.status===503)message="خدمة آستر غير جاهزة الآن. يمكن المحاولة لاحقًا.";
        else if(c==="AI_EMPTY_RESPONSE"||c==="AI_INCOMPLETE_RESPONSE"||(response.status===502&&typeof data?.error==="string"&&data.error.includes("رد مكتمل")))message="لم يصل رد مكتمل من آستر. يمكن إعادة المحاولة.";
        else if(response.status===502)message="لم تتمكن خدمة الذكاء الاصطناعي من إكمال الطلب. يمكن إعادة المحاولة.";
        throw new Error(message);
      }
      if(typeof data?.answer!=="string"||!data.answer.trim())throw new Error("لم يصل نص إجابة من آستر. يمكن إعادة المحاولة.");
      loading.remove();
      const priorQuestion=history.filter(h=>h.role==="user").at(-1)?.content||"";
      const context=/^[أابجدABCD]$/i.test(user.content.trim())?priorQuestion:user.content;
      const prepared=prepareDiagram(data.diagram,context);
      remember(user,data.answer,prepared);const replyNode=addAssistantMessage(data.answer,"bot-message",prepared);
      if(data.partial===true){const note=document.createElement("p");note.className="drawing-note";note.textContent="قد يكون الرد غير مكتمل.";replyNode.appendChild(note);}
    }catch(error){
      loading.remove();lastFailed=user;
      addAssistantMessage(cancelled?"تم إلغاء الانتظار. يمكن إعادة المحاولة.":error.name==="AbortError"?"استغرق الرد وقتًا طويلًا. يمكن إعادة المحاولة.":error.message==="Failed to fetch"?"تعذّر الاتصال. يرجى التحقق من الإنترنت ثم إعادة المحاولة.":error.message,"bot-message",null,null,{error:true,retry:user});
    }finally{clearTimeout(timer);clearTimeout(delayed);busy=false;updateControls();assistantInput.focus();}
  }
  restoreChats();
  window.addEventListener("storage",event=>{
    if(event.key!==storageKey||busy||preparingImage)return;
    try{const state=readChatStore();chats=state.chats;if(activeId&&activeSaved&&!chats.some(c=>c.id===activeId))openConversation(null,false);else renderChatList();}catch{}
  });
  assistantSend.addEventListener("click",()=>sendAssistantMessage());
  assistantInput.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey&&!event.isComposing){event.preventDefault();sendAssistantMessage();}});
});
