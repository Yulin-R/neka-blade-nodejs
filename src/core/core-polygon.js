// Convex silhouettes and swept volumes in world or model coordinates.
export function convexHull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const chain = (entries) => {
    const result = [];
    for (const p of entries) {
      while (result.length > 1 && cross(result.at(-2), result.at(-1), p) <= 0) result.pop();
      result.push(p);
    }
    return result;
  };
  const lower = chain(sorted);
  const upper = chain([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function polygonBoxOverlap(polygon, box) {
  const corners = [
    { x: box.left, y: box.bottom },
    { x: box.left, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.right, y: box.top },
  ];
  const axes = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i],
      next = polygon[(i + 1) % polygon.length];
    axes.push({ x: p.y - next.y, y: next.x - p.x });
  }
  return axes.every((axis) => {
    const a = polygon.map((p) => p.x * axis.x + p.y * axis.y);
    const b = corners.map((p) => p.x * axis.x + p.y * axis.y);
    return Math.min(...a) <= Math.max(...b) && Math.min(...b) <= Math.max(...a);
  });
}
