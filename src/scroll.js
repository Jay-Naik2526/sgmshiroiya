// Shared scroll state read by the 3D scene every frame (no React re-renders).
export const store = {
  stop: 0,            // target (from scroll)
  cur: 0,             // smoothed value the camera is actually at
  _stop: 0,            // float, 0..N-1: which section the viewer is "in"
  px: 0, py: 0,       // pointer, -1..1
  reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
}
