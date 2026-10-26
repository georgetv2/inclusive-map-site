async function optimizePlacePhoto(file) {
  if (!file || file.size > 10 * 1024 * 1024) throw new Error('Choose a photo smaller than 10 MB.');
  let image;
  let objectUrl;
  try {
    if (typeof createImageBitmap === 'function') {
      image = await createImageBitmap(file);
    } else {
      objectUrl = URL.createObjectURL(file);
      image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('Photo could not be opened.'));
        element.src = objectUrl;
      });
    }
    const originalWidth = image.width;
    const originalHeight = image.height;
    if (!originalWidth || !originalHeight) throw new Error('Invalid photo.');
    let scale = Math.min(1, 1600 / Math.max(originalWidth, originalHeight));
    let quality = 0.82;
    for (let attempt = 0; attempt < 7; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(originalWidth * scale));
      canvas.height = Math.max(1, Math.round(originalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Photo processing is unavailable.');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      canvas.width = canvas.height = 0;
      if (!blob) throw new Error('Photo could not be optimized.');
      if (blob.size <= 1.5 * 1024 * 1024) return new File([blob], 'place-photo.jpg', { type: 'image/jpeg' });
      scale *= 0.82;
      quality = Math.max(0.55, quality - 0.06);
    }
    throw new Error('Photo is too large after optimization.');
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (image && typeof image.close === 'function') image.close();
  }
}
