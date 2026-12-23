/** The name of what draws WebGL here, or null when nothing does. */
function graphicsName(): string | null {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return null;
  }
}

/** Programs that draw on the processor when there is no graphics card to use. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Read once: asking opens a WebGL context each time. */
let graphics: string | null | undefined;
const graphicsOnce = () => (graphics === undefined ? (graphics = graphicsName()) : graphics);

type DeviceNavigator = Navigator & {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
};

const asks = (name: string) => new URLSearchParams(window.location.search).get(name) === '1';

/** `?3d=1` insists on 3D, for testing on machines without a graphics card. */
export const insistsOn3D = () => asks('3d');

/**
 * The character carries the home page, so skip the 3D version only when the
 * device asks to save data, is very low on memory, or has no graphics card to
 * draw with. Posed stills stand in for it. `?poster=1` forces them for testing.
 */
export function shouldSkip3D(): boolean {
  const nav = navigator as DeviceNavigator;
  if (asks('poster')) return true;
  if (graphicsOnce() === null) return true;
  if (insistsOn3D()) return false;
  if (nav.connection?.saveData === true) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) return true;
  return SOFTWARE.test(graphicsOnce()!);
}

/** Low-memory machines start without the shadow map and at a lower resolution. */
export function isModestDevice(): boolean {
  const nav = navigator as DeviceNavigator;
  return typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3;
}
