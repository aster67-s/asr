
document.addEventListener("DOMContentLoaded", function () {

  // حاسبة الزوايا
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

  // التفاعل مع رسومات الزوايا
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

  // إظهار القوانين عند الضغط عليها
  document.querySelectorAll("#angleLesson .law-toggle")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        const content = button.nextElementSibling;

        if (!content) return;

        const isHidden = content.hidden;
        content.hidden = !isHidden;

        button.setAttribute(
          "aria-expanded",
          String(isHidden)
        );

        button.textContent = isHidden
          ? "إخفاء القانون"
          : "اضغط لعرض القانون";
      });
    });


  // ASTER AI ASSISTANT

  const assistantInput = document.getElementById("assistantInput");
  const assistantSend = document.getElementById("assistantSend");
  const assistantMessages = document.getElementById("assistantMessages");

  if (assistantInput && assistantSend && assistantMessages) {

    const SVG_NS = "http://www.w3.org/2000/svg";

    // إنشاء عنصر SVG بطريقة آمنة
    function createSVGElement(tag, attributes = {}) {
      const element = document.createElementNS(SVG_NS, tag);

      Object.entries(attributes).forEach(function ([key, value]) {
        element.setAttribute(key, String(value));
      });

      return element;
    }

    // إضافة نص داخل SVG
    function addSVGText(svg, text, x, y, className) {
      const element = createSVGElement("text", {
        x: x,
        y: y,
        class: className,
        "text-anchor": "middle",
        "dominant-baseline": "middle"
      });

      element.textContent = String(text).slice(0, 40);
      svg.appendChild(element);

      return element;
    }

    // التحقق من بيانات الرسم
    function validateDiagram(diagram) {

      if (!diagram || diagram.type !== "polygon") {
        return null;
      }

      if (
        !Array.isArray(diagram.points) ||
        diagram.points.length < 3 ||
        diagram.points.length > 6 ||
        !Array.isArray(diagram.edges) ||
        !Array.isArray(diagram.angles)
      ) {
        return null;
      }

      const names = new Set();

      for (const point of diagram.points) {

        if (
          !point ||
          typeof point.name !== "string" ||
          !point.name.trim() ||
          point.name.length > 5 ||
          !Number.isFinite(point.x) ||
          !Number.isFinite(point.y) ||
          point.x < 0 ||
          point.x > 100 ||
          point.y < 0 ||
          point.y > 100 ||
          names.has(point.name)
        ) {
          return null;
        }

        names.add(point.name);
      }

      const edges = diagram.edges.filter(function (edge) {
        return (
          edge &&
          names.has(edge.from) &&
          names.has(edge.to) &&
          typeof edge.label === "string" &&
          edge.label.length <= 40
        );
      });

      const angles = diagram.angles.filter(function (angle) {
        return (
          angle &&
          names.has(angle.at) &&
          typeof angle.label === "string" &&
          angle.label.length <= 30
        );
      });

      return {
        points: diagram.points,
        edges: edges,
        angles: angles,
        rightAngleAt: names.has(diagram.rightAngleAt)
          ? diagram.rightAngleAt
          : ""
      };
    }

    // رسم علامة الزاوية القائمة
    function drawRightAngle(svg, point, previous, next) {

      const dx1 = previous.x - point.x;
      const dy1 = previous.y - point.y;

      const dx2 = next.x - point.x;
      const dy2 = next.y - point.y;

      const len1 = Math.hypot(dx1, dy1);
      const len2 = Math.hypot(dx2, dy2);

      if (len1 === 0 || len2 === 0) return;

      const size = 15;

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

      const marker = createSVGElement("polyline", {
        points:
          `${x1},${y1} ${x2},${y2} ${x3},${y3}`,
        fill: "none",
        stroke: "#f5c84b",
        "stroke-width": 2
      });

      svg.appendChild(marker);
    }

    // إنشاء الرسم الهندسي
    function renderDiagram(diagram) {

      const validDiagram = validateDiagram(diagram);

      if (!validDiagram) return null;

      const points = validDiagram.points;

      const drawing = document.createElement("div");
      drawing.className = "geometry-drawing";

      const heading = document.createElement("div");
      heading.className = "geo-label";
      heading.textContent = "الرسم الهندسي التوضيحي";

      drawing.appendChild(heading);

      const svg = createSVGElement("svg", {
        viewBox: "0 0 360 260",
        width: "100%",
        role: "img",
        "aria-label": "رسم هندسي توضيحي"
      });

      const mappedPoints = points.map(function (point) {
        return {
          name: point.name,
          x: 30 + point.x * 3,
          y: 20 + (100 - point.y) * 2
        };
      });

      const pointMap = new Map();

      mappedPoints.forEach(function (point) {
        pointMap.set(point.name, point);
      });

      // رسم الشكل
      const polygonPoints = mappedPoints
        .map(function (point) {
          return `${point.x},${point.y}`;
        })
        .join(" ");

      const polygon = createSVGElement("polygon", {
        points: polygonPoints,
        fill: "rgba(245,200,75,0.10)",
        stroke: "#f5c84b",
        "stroke-width": 3,
        "stroke-linejoin": "round"
      });

      svg.appendChild(polygon);

      // رسم أسماء الأضلاع وأطوالها
      validDiagram.edges.forEach(function (edge) {

        const from = pointMap.get(edge.from);
        const to = pointMap.get(edge.to);

        if (!from || !to) return;

        const middleX = (from.x + to.x) / 2;
        const middleY = (from.y + to.y) / 2;

        const offsetX = to.y - from.y;
        const offsetY = from.x - to.x;

        const length = Math.hypot(offsetX, offsetY) || 1;

        const labelX = middleX + (offsetX / length) * 15;
        const labelY = middleY + (offsetY / length) * 15;

        addSVGText(
          svg,
          edge.label,
          labelX,
          labelY,
          "geometry-edge-label"
        );
      });

      // رسم الزاوية القائمة
      if (validDiagram.rightAngleAt) {

        const index = mappedPoints.findIndex(function (point) {
          return point.name === validDiagram.rightAngleAt;
        });

        if (index !== -1) {

          const point = mappedPoints[index];

          const previous =
            mappedPoints[(index - 1 + mappedPoints.length) % mappedPoints.length];

          const next =
            mappedPoints[(index + 1) % mappedPoints.length];

          drawRightAngle(svg, point, previous, next);
        }
      }

      // كتابة قياسات الزوايا
      validDiagram.angles.forEach(function (angle) {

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

      // رسم رؤوس الشكل
      mappedPoints.forEach(function (point) {

        const circle = createSVGElement("circle", {
          cx: point.x,
          cy: point.y,
          r: 4,
          fill: "#f5c84b"
        });

        svg.appendChild(circle);

        addSVGText(
          svg,
          point.name,
          point.x + 13,
          point.y - 13,
          "geometry-point-label"
        );
      });

      drawing.appendChild(svg);

      return drawing;
    }

    // إضافة رسالة المساعد مع إمكانية إرفاق رسم
    function addAssistantMessage(text, type, diagram = null) {

      const message = document.createElement("div");

      message.className = "assistant-message " + type;

      const content = document.createElement("div");
      content.className = "assistant-text";
      content.textContent = String(text);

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
          throw new Error("تعذر الحصول على الرد.");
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

  }

});
