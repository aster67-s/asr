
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

    function addAssistantMessage(text, type) {
      const message = document.createElement("div");

      message.className = "assistant-message " + type;
      message.textContent = text;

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
            body: JSON.stringify({ message: message })
          }
        );

        const data = await response.json();

        loadingMessage.remove();

        if (!response.ok || !data.answer) {
          throw new Error("تعذر الحصول على الرد.");
        }

        addAssistantMessage(data.answer, "bot-message");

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
