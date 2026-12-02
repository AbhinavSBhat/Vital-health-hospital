import { useEffect, useRef } from 'react';

interface SyringeCanvasProps {
  dark: boolean;
}

export function SyringeCanvas({ dark }: SyringeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 1;
    let height = 1;

    const fit = () => {
      const rect = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const TAU = Math.PI * 2;
    type Vec3 = [number, number, number];
    type Poly = { p: Vec3[]; c: string };

    const cyl = (
      r1: number,
      r2: number,
      h: number,
      y: number,
      n: number,
      col: (angle: number) => string
    ): Poly[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU;
        const b = ((i + 1) / n) * TAU;
        return {
          p: [
            [Math.cos(a) * r1, y - h / 2, Math.sin(a) * r1],
            [Math.cos(b) * r1, y - h / 2, Math.sin(b) * r1],
            [Math.cos(b) * r2, y + h / 2, Math.sin(b) * r2],
            [Math.cos(a) * r2, y + h / 2, Math.sin(a) * r2],
          ],
          c: col((a + b) / 2),
        };
      });

    const cap = (r: number, y: number, n: number, col: string): Poly => ({
      p: Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU;
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      }),
      c: col,
    });

    const hsla = (h: number, s: number, l: number, a = 1) =>
      `hsla(${h},${s}%,${l}%,${a})`;

    const t0 = performance.now();

    const frame = (now: number) => {
      if (!canvas.isConnected) return;
      const t = reduced ? 1.2 : (now - t0) / 1000;
      const fy = Math.sin(t * 1.3) * 9;
      const pump = reduced ? 10 : (Math.sin(t * 1.6) + 1) * 16;
      const rx = 0.24 + Math.sin(t * 0.7) * 0.06;
      const ry = 0.35 + Math.sin(t * 0.65) * 0.3;
      const rz = -0.62 + Math.cos(t * 0.5) * 0.04;
      const k = height / 340;

      const transform = (pt: Vec3): Vec3 => {
        let [x, y, z] = pt;
        let a = Math.cos(rx);
        let b = Math.sin(rx);
        [y, z] = [y * a - z * b, y * b + z * a];
        a = Math.cos(ry);
        b = Math.sin(ry);
        [x, z] = [x * a + z * b, -x * b + z * a];
        a = Math.cos(rz);
        b = Math.sin(rz);
        [x, y] = [x * a - y * b, x * b + y * a];
        return [x * k, (y + fy) * k, z * k];
      };

      const project = (pt: Vec3): [number, number] => {
        const s = 640 / (640 + pt[2]);
        return [width / 2 + pt[0] * s, height / 2 + pt[1] * s];
      };

      const spec = (a: number) => Math.pow(Math.max(0, Math.cos(a - 0.5)), 4);
      const glass = (a: number) =>
        dark
          ? `rgba(190,215,255,${0.1 + spec(a) * 0.4})`
          : `rgba(37,86,224,${0.08 + spec(a) * 0.3})`;
      const sh = Math.max(28, 78 - pump);

      const parts = [
        ...cyl(26, 26, 6, -132 + pump, 24, (a) =>
          hsla(222, 80, 45 + Math.cos(a) * 14)
        ),
        cap(26, -135 + pump, 24, hsla(222, 85, 62)),
        ...cyl(6.5, 6.5, 86, -88 + pump, 14, (a) =>
          hsla(215, 18, 72 + Math.cos(a) * 18)
        ),
        ...cyl(19, 19, 13, -44 + pump, 22, (a) =>
          hsla(222, 40, 16 + Math.cos(a) * 8)
        ),
        ...cyl(18.6, 18.6, sh, 41 - sh / 2, 22, (a) =>
          hsla(222, 90, 52 + Math.cos(a) * 14, 0.92)
        ),
        ...cyl(33, 33, 6, -68, 26, (a) =>
          dark
            ? `rgba(226,232,240,${0.7 + Math.cos(a) * 0.2})`
            : `rgba(255,255,255,${0.85 + Math.cos(a) * 0.1})`
        ),
        ...cyl(21.5, 21.5, 114, -11, 26, glass),
        ...cyl(13, 9.5, 16, 54, 18, (a) =>
          hsla(222, 70, 40 + Math.cos(a) * 14)
        ),
        ...cyl(6.5, 4.5, 11, 67, 14, (a) =>
          hsla(210, 25, 78 + Math.cos(a) * 14)
        ),
        ...cyl(2.1, 0.7, 74, 108, 10, (a) =>
          hsla(210, 30, 82 + Math.cos(a) * 12)
        ),
      ]
        .map((shape) => {
          const pts = shape.p.map(transform);
          return {
            p: pts,
            c: shape.c,
            z: pts.reduce((acc, v) => acc + v[2], 0) / pts.length,
          };
        })
        .sort((a, b) => b.z - a.z);

      ctx.clearRect(0, 0, width, height);
      const [gx, gy] = project(transform([0, 0, 0]));
      const gr = 150 * k;
      const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, gr);
      grad.addColorStop(
        0,
        dark ? 'rgba(107,147,255,0.28)' : 'rgba(37,86,224,0.16)'
      );
      grad.addColorStop(1, 'rgba(37,86,224,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = dark
        ? 'rgba(255,255,255,0.16)'
        : 'rgba(16,24,40,0.2)';
      ctx.lineWidth = 0.6;

      for (const shape of parts) {
        const q = shape.p.map(project);
        ctx.beginPath();
        q.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])));
        ctx.closePath();
        ctx.fillStyle = shape.c;
        ctx.fill();
        ctx.stroke();
      }

      ctx.lineCap = 'round';
      [-46, -33, -20, -7, 6, 19, 32].forEach((y, i) => {
        const sp = i % 2 ? 0.24 : 0.42;
        const a = project(transform([Math.sin(-sp) * 21.8, y, -Math.cos(sp) * 21.8]));
        const b = project(transform([Math.sin(sp) * 21.8, y, -Math.cos(sp) * 21.8]));
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.strokeStyle = dark
          ? 'rgba(255,255,255,0.7)'
          : 'rgba(16,24,40,0.6)';
        ctx.lineWidth = i % 2 ? 1 : 1.6;
        ctx.stroke();
      });

      if (!reduced) raf = requestAnimationFrame(frame);
    };

    fit();
    const observer = new ResizeObserver(() => {
      fit();
      if (reduced) frame(0);
    });
    observer.observe(box);
    frame(t0);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [dark]);

  return (
    <div ref={boxRef} className="h-[300px] w-full lg:h-[360px]">
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
}
