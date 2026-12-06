import type { SkillAssessment } from './skill-analysis';

const directions = [
  [0, -1],
  [Math.sqrt(3) / 2, -0.5],
  [Math.sqrt(3) / 2, 0.5],
  [0, 1],
  [-Math.sqrt(3) / 2, 0.5],
  [-Math.sqrt(3) / 2, -0.5],
];

function point(index: number, radius: number) {
  const [dx, dy] = directions[index];
  return { x: 210 + dx * radius, y: 142 + dy * radius };
}

const fullRadius = 110;
const grid = [1, 2, 3, 4, 5].map((level) =>
  directions
    .map((_, i) => {
      const { x, y } = point(i, (level / 5) * fullRadius);
      return `${x},${y}`;
    })
    .join(' '),
);

export function SkillRadar({ skills }: { skills: SkillAssessment[] }) {
  const points = skills.map(({ score }, i) =>
    score === null ? null : point(i, (score / 5) * fullRadius),
  );
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 420 284"
      className="mx-auto block w-full max-w-lg"
    >
      <g className="stroke-primary-200" fill="none">
        {grid.map((points) => (
          <polygon key={points} points={points} />
        ))}
        {skills.map(({ key }, i) => {
          const { x, y } = point(i, fullRadius);
          return <line key={key} x1={210} y1={142} x2={x} y2={y} />;
        })}
      </g>
      {points.every((p) => p !== null) && (
        <polygon className="fill-info/35" points={points.map((p) => `${p.x},${p.y}`).join(' ')} />
      )}
      {skills.map(({ key, label }, i) => {
        const p = points[i];
        const next = points[(i + 1) % points.length];
        const { x, y } = point(i, fullRadius + 15);
        return (
          <g key={key}>
            {p && next && (
              <line
                x1={p.x}
                y1={p.y}
                x2={next.x}
                y2={next.y}
                className="stroke-blue-500"
                strokeWidth={2}
              />
            )}
            {p && <circle cx={p.x} cy={p.y} r={3.5} className="fill-blue-600" />}
            <text
              x={x}
              y={y}
              dy=".35em"
              textAnchor={i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end'}
              className="fill-text-secondary text-[13px]"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
