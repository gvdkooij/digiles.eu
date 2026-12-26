// Toon de code alleen bij de voorvertoning en tijdens pauzes.
function videoMetQR(video) {
  if (typeof qrcode !== 'function') return video;
  const frame = document.createElement('div');
  frame.className = 'video-frame';
  const link = document.createElement('a');
  link.className = 'video-qr';
  link.target = '_blank';
  link.rel = 'noopener';
  const image = document.createElement('img');
  image.alt = 'QR-code naar deze video';
  link.append(image, 'Scan met je telefoon');
  frame.append(video, link);

  function update() {
    link.hidden = !video.paused || !video.src;
    if (link.hidden || link.href === video.src) return;
    try {
      const code = qrcode(0, 'M');
      code.addData(video.src);
      code.make();
      image.src = code.createDataURL(5, 20);
      link.href = video.src;
    } catch {
      link.hidden = true;
    }
  }
  for (const event of ['loadstart', 'play', 'pause', 'ended']) video.addEventListener(event, update);
  update();
  return frame;
}
