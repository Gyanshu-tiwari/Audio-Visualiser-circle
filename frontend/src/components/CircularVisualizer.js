
import { useRef, useEffect } from "react";
import useAudioVisualizer from "../hooks/useAudioVisualizer";

export default function CircularVisualizer() {
  const canvasRef = useRef();
  const dataRef = useRef(new Uint8Array(256));
  const levelRef = useRef(0);

  // pass a callback to update the dataRef without triggering re-renders
  useAudioVisualizer((payload) => {
    if (!payload) return;
    dataRef.current = payload.data || dataRef.current;
    levelRef.current = payload.level || levelRef.current;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId;
    const phaseRef = { arr: null };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    function draw() {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const baseRadius = Math.min(w, h) * 0.2;

      const data = dataRef.current;
      const level = Math.min(1, Math.max(0, levelRef.current || 0));
      if (!data || data.length === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      // (background glow moved later so it's rendered beneath strings)

      // main waveform path
      const len = data.length;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      // prepare per-point phase offsets once
      if (!phaseRef.arr || phaseRef.arr.length !== len) {
        const arr = new Float32Array(len);
        for (let i = 0; i < len; i++) arr[i] = Math.random() * Math.PI * 2;
        phaseRef.arr = arr;
      }

      const t = performance.now() * 0.001;
      // uniform global amplitude multiplier based on level — keeps amplitude change equal in all directions
      const globalAmp = 1 + level * 2.2;
      const waveCount = 2 + Math.round(level * 3);
      const speed = 0.9 + level * 2.0;
      const waveStrengthBase = 0.18 + level * 0.9; // base wiggle strength

      // compute three braided strings (exactly 3) — each string is a ring with per-point small wiggles
      const strings = 3;
      const lenPoints = len;

      // precompute radial for each point as uniform base + small per-band wiggle
      const pointsByString = [];
      for (let s = 0; s < strings; s++) {
        const pts = new Array(lenPoints);
        const sOffset = (s / strings) * Math.PI * 2; // rotational offset per string
        for (let i = 0; i < lenPoints; i++) {
          const v = data[i] / 255; // band contribution used only for texture
          const angle = (i / lenPoints) * Math.PI * 2;

          // uniform base radius scaled by globalAmp
          const uniformRadius = baseRadius * globalAmp;

          // small point wiggle: sin over angle+phase + band-driven micro modulation
          const pphase = phaseRef.arr[i] + angle * waveCount + t * speed + s * 0.9;
          const wiggle = Math.sin(pphase) * (waveStrengthBase * (0.6 + v * 0.9));

          const radius = uniformRadius + wiggle * baseRadius;
          const x = cx + Math.cos(angle + sOffset) * radius;
          const y = cy + Math.sin(angle + sOffset) * radius;
          pts[i] = { x, y, v };
        }
        pointsByString.push(pts);
      }

      // draw glow (depends on global level)
      const glowRadius = baseRadius * (1 + level * 3.4);
      const grad = ctx.createRadialGradient(cx, cy, baseRadius * 0.25, cx, cy, glowRadius);
      grad.addColorStop(0, `rgba(0,229,255,${0.06 + level * 0.18})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // draw 3 strings as layered strokes
      for (let s = 0; s < strings; s++) {
        const pts = pointsByString[s];
        // stroke styling per string (outer wider & fainter, inner thinner & brighter)
        const alpha = 0.35 * (0.75 + s * 0.25);
        const width = [10, 4, 2.4][s];
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        const hue = 190 - Math.round(level * 60);
        ctx.strokeStyle = `hsla(${hue},95%,55%,${alpha})`;
        ctx.lineWidth = width;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    }
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // container styles give canvas space to be responsive
  return (
    <div style={{ width: 400, height: 400, maxWidth: "70vw", maxHeight: "70vh" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
