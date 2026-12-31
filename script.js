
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
    "#angleLesson .angle-demo"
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
        button.setAttribute("aria-pressed", "true");

        info.textContent =
          button.dataset.info || "لا يوجد شرح مضاف لهذا القانون.";
      });
    });
  });

  // =========================
  // إظهار القوانين
  // =========================

  document.querySelectorAll("#angleLesson .law-toggle")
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

  const SVG_NS = "http://www.w3.org/2000/svg";

  // =========================
  // تعريب أسماء الرسومات
  // =========================

  function getArabicDiagramTitle(title, type, solidKind) {
    const names = {
      triangle: "مثلث",
      right_triangle: "مثلث قائم الزاوية",
      polygon: "مضلع هندسي",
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

    element.textContent = String(text).slice(0, 50);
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

    drawing.appendChild(svg);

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

    const points = diagram.points.slice(0, 12);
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
      (points.length < 3 || points.length > 8)
    ) {
      return null;
    }

    if (diagram.type === "circle") {
      if (
        !validNumber(diagram.centerX, 0, 100) ||
        !validNumber(diagram.centerY, 0, 100) ||
        !validNumber(diagram.radius, 1, 50)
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
        diagram.type === "coordinate_plane"
      ) {
        return names.has(edge.from) && names.has(edge.to);
      }

      return true;
    }).slice(0, 16);

    const angles = diagram.angles.filter(function (angle) {
      return (
        angle &&
        typeof angle.at === "string" &&
        names.has(angle.at) &&
        typeof angle.label === "string" &&
        angle.label.length <= 30
      );
    }).slice(0, 12);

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

  // تحويل إحداثيات النقاط إلى مساحة SVG
  function mapPoints(points) {
    return points.map(function (point) {
      return {
        name: point.name,
        x: 30 + point.x * 3,
        y: 20 + (100 - point.y) * 2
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

  function renderPolygon(diagram) {
    const { drawing, svg } = createDrawing(
      diagram.shape || "الشكل الهندسي",
      diagram.type
    );

    const points = mapPoints(diagram.points);
    const pointMap = new Map();

    points.forEach(function (point) {
      pointMap.set(point.name, point);
    });

    const polygon = createSVGElement("polygon", {
      points: points.map(p => `${p.x},${p.y}`).join(" "),
      fill: "rgba(245,200,75,0.10)",
      stroke: "#f5c84b",
      "stroke-width": 3,
      "stroke-linejoin": "round"
    });

    svg.appendChild(polygon);

    diagram.edges.forEach(function (edge) {
      const from = pointMap.get(edge.from);
      const to = pointMap.get(edge.to);

      if (!from || !to || !edge.label) return;

      const middleX = (from.x + to.x) / 2;
      const middleY = (from.y + to.y) / 2;

      const dx = to.y - from.y;
      const dy = from.x - to.x;
      const length = Math.hypot(dx, dy) || 1;

      addSVGText(
        svg,
        edge.label,
        middleX + (dx / length) * 15,
        middleY + (dy / length) * 15,
        "geometry-edge-label"
      );
    });

    if (diagram.rightAngleAt) {
      const index = points.findIndex(
        p => p.name === diagram.rightAngleAt
      );

      if (index !== -1) {
        drawRightAngle(
          svg,
          points[index],
          points[(index - 1 + points.length) % points.length],
          points[(index + 1) % points.length]
        );
      }
    }

    diagram.angles.forEach(function (angle) {
      const point = pointMap.get(angle.at);
      if (!point) return;

      addSVGText(
        svg,
        angle.label,
        point.x + 23,
        point.y + 20,
        "geometry-angle-label"
      );
    });

    points.forEach(function (point) {
      svg.appendChild(createSVGElement("circle", {
        cx: point.x,
        cy: point.y,
        r: 4,
        fill: "#f5c84b"
      }));

      addSVGText(
        svg,
        point.name,
        point.x + 13,
        point.y - 13,
        "geometry-point-label"
      );
    });

    return drawing;
  }

  // =========================
  // رسم الدوائر والقطاعات
  // =========================

  function renderCircle(diagram) {
    const { drawing, svg } = createDrawing(
      diagram.shape || "الدائرة",
      diagram.type
    );

    const cx = 30 + diagram.centerX * 3;
    const cy = 20 + (100 - diagram.centerY) * 2;
    const radius = diagram.radius * 1.8;

    svg.appendChild(createSVGElement("circle", {
      cx,
      cy,
      r: radius,
      fill: "rgba(245,200,75,0.08)",
      stroke: "#f5c84b",
      "stroke-width": 3
    }));

    // رسم نصف القطر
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

    if (diagram.edges.length && diagram.edges[0].label) {
      addSVGText(
        svg,
        diagram.edges[0].label,
        (cx + x1) / 2 + 8,
        (cy + y1) / 2 - 12,
        "geometry-edge-label"
      );
    }

    // رسم القوس عند طلب قطاع
    if (
      diagram.type === "circle" &&
      diagram.shape &&
      diagram.shape.includes("قطاع") &&
      diagram.startAngle !== diagram.endAngle
    ) {
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy - radius * Math.sin(end);

      const largeArc = Math.abs(end - start) > Math.PI ? 1 : 0;

      const path = createSVGElement("path", {
        d: `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 0 ${x2} ${y2} Z`,
        fill: "rgba(245,200,75,0.20)",
        stroke: "#f5c84b",
        "stroke-width": 2
      });

      svg.insertBefore(path, svg.firstChild);
    }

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

    const left = 40;
    const right = 335;
    const top = 20;
    const bottom = 225;

    const xRange = diagram.xMax - diagram.xMin;
    const yRange = diagram.yMax - diagram.yMin;

    function mapX(value) {
      return left + ((value - diagram.xMin) / xRange) * (right - left);
    }

    function mapY(value) {
      return bottom - ((value - diagram.yMin) / yRange) * (bottom - top);
    }

    // خطوط الشبكة الرأسية
    for (let i = 0; i <= 10; i++) {
      const x = left + (i / 10) * (right - left);

      svg.appendChild(createSVGElement("line", {
        x1: x,
        y1: top,
        x2: x,
        y2: bottom,
        stroke: "rgba(255,255,255,0.10)",
        "stroke-width": 1
      }));
    }

    // خطوط الشبكة الأفقية
    for (let i = 0; i <= 8; i++) {
      const y = top + (i / 8) * (bottom - top);

      svg.appendChild(createSVGElement("line", {
        x1: left,
        y1: y,
        x2: right,
        y2: y,
        stroke: "rgba(255,255,255,0.10)",
        "stroke-width": 1
      }));
    }

    // تحديد مكان المحورين
    const axisX = diagram.xMin <= 0 && diagram.xMax >= 0
      ? mapX(0)
      : left;

    const axisY = diagram.yMin <= 0 && diagram.yMax >= 0
      ? mapY(0)
      : bottom;

    svg.appendChild(createSVGElement("line", {
      x1: left,
      y1: axisY,
      x2: right,
      y2: axisY,
      stroke: "#f5c84b",
      "stroke-width": 2
    }));

    svg.appendChild(createSVGElement("line", {
      x1: axisX,
      y1: bottom,
      x2: axisX,
      y2: top,
      stroke: "#f5c84b",
      "stroke-width": 2
    }));

    addSVGText(svg, "X", right - 5, axisY - 12, "geometry-point-label");
    addSVGText(svg, "Y", axisX + 12, top + 8, "geometry-point-label");

    const mapped = diagram.points.map(function (point) {
      return {
        name: point.name,
        x: mapX(diagram.xMin + (point.x / 100) * xRange),
        y: mapY(diagram.yMin + (point.y / 100) * yRange)
      };
    });

    const pointMap = new Map();

    mapped.forEach(p => pointMap.set(p.name, p));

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

      addSVGText(
        svg,
        point.name,
        point.x + 12,
        point.y - 13,
        "geometry-point-label"
      );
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

  // =========================
  // اختيار نوع الرسم المناسب
  // =========================

  function renderDiagram(diagram) {
    const valid = validateDiagram(diagram);

    if (!valid) return null;

    try {
      switch (valid.type) {
        case "polygon":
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

  function formatMathText(text) {
    return String(text)
      .replace(/\$\$/g, "")
      .replace(/\$([^$]+)\$/g, "$1")
      .replace(/\^2\b/g, "²")
      .replace(/\^3\b/g, "³")
      .replace(/\^1\b/g, "¹")
      .replace(/\sqrt\(([^)]+)\)/g, "√($1)")
      .replace(/\*/g, " × ");
  }

  // =========================
  // إضافة رسالة
  // =========================

  function addAssistantMessage(text, type, diagram = null) {
    const message = document.createElement("div");

    message.className = "assistant-message " + type;

    const content = document.createElement("div");
    content.className = "assistant-text";
    content.textContent = formatMathText(text);

    message.appendChild(content);

    if (type === "bot-message" && diagram) {
      const drawing = renderDiagram(diagram);

      if (drawing) {
        message.appendChild(drawing);
      }
    }

    assistantMessages.appendChild(message);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }

  // =========================
  // إرسال السؤال إلى ASTER
  // =========================

  async function sendAssistantMessage() {
    const message = assistantInput.value.trim();

    if (!message || assistantSend.disabled) return;

    addAssistantMessage(message, "user-message");

    assistantInput.value = "";
    assistantSend.disabled = true;
    assistantSend.textContent = "جارٍ الإرسال...";

    const loadingMessage = document.createElement("div");
    loadingMessage.className = "assistant-message bot-message";
    loadingMessage.textContent = "آستر يفكر...";

    assistantMessages.appendChild(loadingMessage);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;

    try {
      const response = await fetch(
        "https://aster.charity009p.workers.dev",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: message
          })
        }
      );

      const data = await response.json();

      loadingMessage.remove();

      if (!response.ok || !data.answer) {
        throw new Error(
          data.details || data.error || "تعذر الحصول على الرد."
        );
      }

      addAssistantMessage(
        data.answer,
        "bot-message",
        data.diagram
      );

    } catch (error) {
      loadingMessage.remove();

      addAssistantMessage(
        "حدث خطأ أثناء الاتصال. حاول مرة أخرى بعد قليل.",
        "bot-message"
      );

      console.error("ASTER AI Error:", error);

    } finally {
      assistantSend.disabled = false;
      assistantSend.textContent = "إرسال ↑";
      assistantInput.focus();
    }
  }

  assistantSend.addEventListener("click", sendAssistantMessage);

  assistantInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendAssistantMessage();
    }
  });

});
