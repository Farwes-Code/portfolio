"use client";

export type Tier = "high" | "mid" | "low";

let cached: Tier | null = null;

function rendererName() {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return String(name || "").toLowerCase();
  } catch {
    return "";
  }
}

/**
 * A rough guess at what the device can handle. Software renderers and tiny
 * machines get "low": the heavy effects are skipped there and simple versions shown.
 */
export function qualityTier(): Tier {
  if (cached) return cached;
  if (typeof navigator === "undefined") return "high";
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const gpu = rendererName();
  const weakIntel = /intel/.test(gpu) && /(gma|hd graphics [2-5]000|uhd graphics 6)/.test(gpu);
  if (!gpu || /swiftshader|llvmpipe|software|basic render/.test(gpu) || cores <= 2 || (mem !== undefined && mem <= 2)) cached = "low";
  else if (cores <= 4 || weakIntel || (mem !== undefined && mem <= 4)) cached = "mid";
  else cached = "high";
  return cached;
}
