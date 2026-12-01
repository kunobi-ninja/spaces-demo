/*
 * A picked photo, made small enough to keep in the card's store: cropped to the polaroid's 4:5,
 * at most 360×450 pixels, as a JPEG data URL (about 20–40 KB). The original never leaves the device.
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    const W = 360
    const H = 450
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight)
    const sw = W / scale
    const sh = H / scale
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const g = canvas.getContext('2d')
    if (!g) throw new Error('no canvas')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 3, sw, sh, 0, 0, W, H)
    return canvas.toDataURL('image/jpeg', 0.78)
  } finally {
    URL.revokeObjectURL(url)
  }
}
