
document.addEventListener("DOMContentLoaded", function () {

  const angleButton = document.getElementById("calculateAngle");
  const angleType = document.getElementById("angleType");
  const knownAngle = document.getElementById("knownAngle");
  const angleResult = document.getElementById("angleResult");

  // تشغيل حاسبة الزوايا عند وجود عناصرها
  if (!angleButton || !angleType || !knownAngle || !angleResult) {
    return;
  }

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

    const unknown = total - known;

    angleResult.textContent =
      "قياس الزاوية المجهولة = " + unknown + "°";

  });

});

document.addEventListener("DOMContentLoaded", function () {
  const slider = document.getElementById("angleSlider");

  if (!slider) return;

  const oneValue = document.getElementById("angleOneValue");
  const twoValue = document.getElementById("angleTwoValue");
  const ray = document.getElementById("angleRay");
  const numberOne = document.getElementById("angleNumberOne");
  const numberTwo = document.getElementById("angleNumberTwo");
  const sectorOne = document.getElementById("sectorOne");
  const sectorTwo = document.getElementById("sectorTwo");
  const explanation = document.getElementById("angleExplanation");

  function updateAngle() {
    const angle = Number(slider.value);
    const second = 180 - angle;

    oneValue.textContent = angle + "°";
    twoValue.textContent = second + "°";

    const radians = angle * Math.PI / 180;
    const x = 150 - 100 * Math.cos(radians);
    const y = 105 - 100 * Math.sin(radians);

    ray.setAttribute("x2", x);
    ray.setAttribute("y2", y);

    const midOne = Math.PI - radians / 2;
    const midTwo = (Math.PI - radians) / 2;

    numberOne.setAttribute("x", 150 + 42 * Math.cos(midOne));
    numberOne.setAttribute("y", 105 - 42 * Math.sin(midOne));

    numberTwo.setAttribute("x", 150 + 48 * Math.cos(midTwo));
    numberTwo.setAttribute("y", 105 - 48 * Math.sin(midTwo));

    sectorOne.setAttribute(
      "d",
      `M150 105 L65 105 A85 85 0 0 0 ${150 - 85 * Math.cos(radians)} ${105 - 85 * Math.sin(radians)} Z`
    );

    sectorTwo.setAttribute(
      "d",
      `M150 105 L${150 - 85 * Math.cos(radians)} ${105 - 85 * Math.sin(radians)} A85 85 0 0 0 235 105 Z`
    );
  }

  slider.addEventListener("input", updateAngle);

  document.querySelectorAll("#angleLesson .angle-select")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        const selected = button.dataset.angle;

        if (selected === "one") {
          explanation.textContent =
            "الزاوية ١ قياسها " + slider.value +
            "°، وهي مكملة للزاوية ٢.";
        } else {
          explanation.textContent =
            "الزاوية ٢ قياسها " + (180 - Number(slider.value)) +
            "°، ومجموعهما 180°.";
        }
      });
    });

  updateAngle();
});

