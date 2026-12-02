(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");

  if (!canvas || !context) {
    throw new Error("Unable to initialize the game canvas.");
  }

  const state = {
    width: 0,
    height: 0,
    elapsed: 0,
    previousFrameTime: 0,
  };

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;

    state.width = bounds.width;
    state.height = bounds.height;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    render();
  }

  function update(deltaTime) {
    state.elapsed += deltaTime;
  }

  function render() {
    const { width, height } = state;
    if (!width || !height) return;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#171d20";
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#e4a95c";
    context.font = "600 14px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      "Your game begins here",
      width / 2,
      height / 2 + Math.sin(state.elapsed * 2) * 3,
    );
  }

  function frame(timestamp) {
    const deltaTime = state.previousFrameTime
      ? Math.min((timestamp - state.previousFrameTime) / 1000, 0.1)
      : 0;

    state.previousFrameTime = timestamp;
    update(deltaTime);
    render();
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
