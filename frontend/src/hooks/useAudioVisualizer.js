
import { useEffect } from "react";
import { socket } from "../services/socket";

export default function useAudioVisualizer(onData) {
  useEffect(() => {
    let audioCtx, analyser, rafId, stream;
    const RAW_SIZE = 1024;
    const OUT_SIZE = 256; // downsample to fewer points for smooth drawing
    const raw = new Uint8Array(RAW_SIZE);
    let lastSent = 0;
    const SEND_INTERVAL_MS = 33; // ~30fps
    let level = 0; // smoothed RMS (0..1)

    function downsampleAndComputeLevel(src, dstLen) {
      const dst = new Uint8Array(dstLen);
      const step = Math.floor(src.length / dstLen);
      let sumSq = 0;
      for (let i = 0; i < dstLen; i++) {
        let s = 0;
        const start = i * step;
        const end = Math.min(start + step, src.length);
        for (let j = start; j < end; j++) s += src[j];
        const avg = Math.round(s / Math.max(1, end - start));
        dst[i] = avg;
        // accumulate for RMS
        const n = avg / 255;
        sumSq += n * n;
      }
      const rms = Math.sqrt(sumSq / dstLen);
      return { dst, rms };
    }

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = RAW_SIZE;
        source.connect(analyser);

        function loop() {
          analyser.getByteFrequencyData(raw);
          // throttled updates
          const now = performance.now();
          if (now - lastSent >= SEND_INTERVAL_MS) {
            lastSent = now;
            const { dst, rms } = downsampleAndComputeLevel(raw, OUT_SIZE);
              // smooth level (low-pass) — slightly faster response for liveliness
              level = level * 0.75 + rms * 0.25;
            const payload = { data: dst, level };
            try {
              onData(payload);
            } catch (err) {
              console.error("onData callback error:", err);
            }
            if (window.socket && window.socket.readyState === 1) {
              try {
                window.socket.send(dst.buffer);
              } catch (err) {
                console.warn("Socket send error:", err);
              }
            }
          }
          rafId = requestAnimationFrame(loop);
        }

        loop();
      } catch (err) {
        console.error("Could not access microphone:", err);
      }
    }

    start();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioCtx && audioCtx.state !== "closed") audioCtx.close();
    };
  }, [onData]);
}
