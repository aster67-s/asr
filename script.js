
document.addEventListener("DOMContentLoaded", function () {

  // حاسبة الزوايا القديمة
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

  // التفاعل مع رسومات درس الزوايا
  document.querySelectorAll("#angleLesson .angle-demo")
    .forEach(function (demo) {

      const info = demo.querySelector(".angle-info");
      const buttons = demo.querySelectorAll(".angle-select");

      buttons.forEach(function (button) {

        button.addEventListener("click", function () {

          buttons.forEach(function (item) {
            item.style.background = "#1c2940";
            item.style.borderColor = "#59677f";
          });

          button.style.background = "#35445e";
          button.style.borderColor = "#f5c84b";

          info.textContent = button.dataset.info;
        });

      });

    });

});
