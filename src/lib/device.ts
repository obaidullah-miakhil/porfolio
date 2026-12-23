function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type DeviceNavigator = Navigator & {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
};

/**
 * The character carries the home page, so skip the 3D version only when the
 * device asks to save data, is very low on memory, or has no WebGL. Posed
 * stills stand in for it. `?poster=1` forces them for testing.
 */
export function shouldSkipStoryAvatar(): boolean {
  const nav = navigator as DeviceNavigator;
  if (new URLSearchParams(window.location.search).get('poster') === '1') return true;
  if (nav.connection?.saveData === true) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) return true;
  return !isWebGLAvailable();
}

/** Phones and low-memory machines start without the shadow map. */
export function isModestDevice(): boolean {
  const nav = navigator as DeviceNavigator;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) return true;
  return window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
}
