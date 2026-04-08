/**
 * Resize + JPEG-compress an image in the browser for storing in Firestore
 * (data URL string). Keeps total document size under Firestore's 1 MiB limit
 * without using Firebase Storage.
 *
 * @param {File} file
 * @param {{ maxEdge?: number, quality?: number, maxOutputChars?: number }} [opts]
 * @returns {Promise<string>} data URL (image/jpeg)
 */
export function compressImageToDataUrl(
  file,
  { maxEdge = 400, quality = 0.82, maxOutputChars = 650_000 } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) {
      reject(new Error('Please choose an image file.'));
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (!w || !h) {
        reject(new Error('Could not read image dimensions.'));
        return;
      }

      const scale = Math.min(1, maxEdge / w, maxEdge / h);
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image in this browser.'));
        return;
      }
      ctx.drawImage(img, 0, 0, cw, ch);

      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length > maxOutputChars) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.65);
      }
      if (dataUrl.length > maxOutputChars) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.5);
      }
      if (dataUrl.length > maxOutputChars) {
        reject(
          new Error(
            'Photo is still too large. Try a smaller or simpler image.'
          )
        );
        return;
      }
      resolve(dataUrl);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read this image.'));
    };

    img.src = objectUrl;
  });
}
