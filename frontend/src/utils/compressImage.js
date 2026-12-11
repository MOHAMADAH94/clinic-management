/**
 * ضغط صورة الهوية قبل الرفع لتوفير مساحة الاستضافة.
 * يُرجع Blob بصيغة JPEG أو null إن فشل الضغط.
 */
export async function compressIdPhoto(file, { maxWidth = 960, quality = 0.65 } = {}) {
  if (!file || !file.type?.startsWith('image/')) {
    return null;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
  });

  if (!blob) return null;
  return new File([blob], 'id_photo.jpg', { type: 'image/jpeg' });
}
