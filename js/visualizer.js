export const drawWaveform = (canvas, ctx, analyser, dataArray) => {
  let phase = 0;
  let currentAmplitude = 3;
  const idleAmplitude = 3;
  const maxAmplitude = canvas.height / 3;
  let animationId;

  const draw = () => {
    animationId = requestAnimationFrame(draw);
    analyser.getByteFrequencyData(dataArray);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#e0e0e0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const avgFreq = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    const isTalking = avgFreq > 10;
    const boosted = avgFreq * 1.5;
    const targetAmplitude = isTalking
      ? Math.min(boosted, maxAmplitude)
      : idleAmplitude;

    currentAmplitude += (targetAmplitude - currentAmplitude) * 0.2;

    ctx.beginPath();
    const frequency = 0.06;
    const centerY = canvas.height / 2;

    ctx.moveTo(0, centerY);
    for (let x = 0; x <= canvas.width; x++) {
      const y = currentAmplitude * Math.sin(x * frequency + phase) + centerY;
      ctx.lineTo(x, y);
    }

    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();

    ctx.fillStyle = "#a5c4f4";
    ctx.fill();

    phase += 0.1;
  };

  draw();
  return () => cancelAnimationFrame(animationId); // Returns cleanup function
};