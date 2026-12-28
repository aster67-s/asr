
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

});
