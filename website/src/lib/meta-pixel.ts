// Empty until the pixel is approved: without an ID the consent panel, policies
// and pages contain no Meta code. See operations/meta-pixel.md.
const defaultPixelId = "";

export const metaPixelId =
  import.meta.env.PUBLIC_META_PIXEL_ID?.trim() || defaultPixelId;
