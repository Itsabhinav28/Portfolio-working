import type { CSSProperties, ReactNode } from "react";

/* Tech icons circling a planet or a sun. The motion layer reads the data attributes and moves the chips. */
export function Orbit({
  className,
  rings,
  r0 = 0.56,
  step = 0.17,
  tilt = 0.3,
  children,
}: {
  className: string;
  rings: string[][];
  r0?: number;
  step?: number;
  tilt?: number;
  children: ReactNode;
}) {
  return (
    <div className={className} data-orbit="">
      {children}
      {rings.map((names, k) => {
        const rx = r0 + k * step;
        const size: CSSProperties = { width: `${rx * 200}%`, height: `${rx * 200 * tilt}%` };
        return [
          <i key={`b${k}`} className="ell" data-rx={rx} data-tilt={tilt} style={size} />,
          <i key={`f${k}`} className="ell f" data-rx={rx} data-tilt={tilt} style={size} />,
          ...names.map((n, j) => (
            <span
              key={`${k}-${n}`}
              className="chip"
              title={n}
              data-rx={rx}
              data-ry={rx * tilt}
              data-a={(j / names.length) * 6.2832 + k * 1.1}
              data-sp={(k % 2 ? -1 : 1) * (0.42 - k * 0.1)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/ic/${n}.svg`} alt={n} />
            </span>
          )),
        ];
      })}
    </div>
  );
}
