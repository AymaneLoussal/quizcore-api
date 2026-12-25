/** Additionne des points au centième près (0.1 + 0.2 donne 0.3, pas 0.30000000000000004). */
export function sumPoints(points: number[]): number {
  return (
    Math.round(points.reduce((total, value) => total + value, 0) * 100) / 100
  );
}
