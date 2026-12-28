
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
