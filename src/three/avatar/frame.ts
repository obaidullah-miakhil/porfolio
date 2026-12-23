/** Framing shared by him, his world and the page's CSS. */

/** The floor sits this far down the canvas; keep in step with --stage-h in story.css. */
export const FLOOR_AT = 0.84;
/** Canvas height in metres at the character's depth. */
export const VIEW_METRES = 2.62;

/** A long lens, level at waist height, so verticals stay straight. */
export const CAMERA_FOV = 24;
export const CAMERA_Z = VIEW_METRES / 2 / Math.tan((CAMERA_FOV / 2) * (Math.PI / 180));
export const CAMERA_Y = VIEW_METRES * (FLOOR_AT - 0.5);
