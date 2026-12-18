// Draw once per resize. CSS handles the short entrance animation.
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');

function drawMatrix() {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  context.font = '12px Plex, monospace';
  context.fillStyle = '#48fda6';
  const glyphs = '010110ABCDEF2345789<>:/+';
  for (let x = 4; x < width; x += 19) {
    const intensity = .08 + Math.random() ** 3 * .42;
    for (let y = -Math.random() * 380; y < height;) {
      const length = 5 + Math.floor(Math.random() * 21);
      for (let i = 1; i <= length; i++, y += 17) {
        context.globalAlpha = intensity * (i / length) * (.5 + Math.random() * .5);
        context.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], x, y);
      }
      y += 50 + Math.random() * 140;
    }
  }
}

document.fonts.ready.then(() => new ResizeObserver(drawMatrix).observe(canvas));
