/** Packs PNG images into one `.ico` file (the PNG-in-ICO form every current browser reads). */
export function buildIco(
  images: ReadonlyArray<{ size: number; png: Uint8Array }>,
): Uint8Array<ArrayBuffer> {
  const headerSize = 6 + images.length * 16
  const total = headerSize + images.reduce((sum, image) => sum + image.png.length, 0)
  const out = new Uint8Array(total)
  const view = new DataView(out.buffer)

  view.setUint16(0, 0, true) // reserved
  view.setUint16(2, 1, true) // type: icon
  view.setUint16(4, images.length, true)

  let offset = headerSize
  images.forEach((image, index) => {
    const entry = 6 + index * 16
    // A size of 256 is stored as 0.
    view.setUint8(entry, image.size >= 256 ? 0 : image.size)
    view.setUint8(entry + 1, image.size >= 256 ? 0 : image.size)
    view.setUint8(entry + 2, 0) // palette colours
    view.setUint8(entry + 3, 0) // reserved
    view.setUint16(entry + 4, 1, true) // colour planes
    view.setUint16(entry + 6, 32, true) // bits per pixel
    view.setUint32(entry + 8, image.png.length, true)
    view.setUint32(entry + 12, offset, true)
    out.set(image.png, offset)
    offset += image.png.length
  })

  return out
}
