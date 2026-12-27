/** The part of `document` the check uses. */
export interface ProbeDocument {
  createElement(tag: string): unknown;
}

/** Pages that have answered yes. */
const answeredYes = new WeakSet<ProbeDocument>();

/**
 * True if a WebGL2 context can be made. Never throws. The context made to ask is released at
 * once: browsers cap how many may be alive and may drop an old one, which could be the game's.
 * A yes is remembered for the page (its document). A no is asked again, so a brief failure
 * does not remove 3D until the page is reloaded.
 */
export function webgl2Available(page?: ProbeDocument): boolean {
  try {
    const doc = page ?? document;
    if (answeredYes.has(doc)) return true;
    const canvas = doc.createElement('canvas') as Pick<HTMLCanvasElement, 'getContext'>;
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    answeredYes.add(doc);
    release(gl);
    return true;
  } catch {
    return false;
  }
}

function release(gl: WebGL2RenderingContext): void {
  try {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // WebGL2 works all the same; the browser collects the canvas later
  }
}
