/** Geometry of the globe: directions, the route between the four cities, and where the sun stands. */
export type Vec3 = [number, number, number];

const RAD = Math.PI / 180;

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function normalize(v: Vec3): Vec3 {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/** Point on the unit globe for a latitude and longitude in degrees. */
export function point(lat: number, lon: number): Vec3 {
  return [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

/** East, north and outward direction at the place in the middle of the picture: the camera's axes. */
export function axes(lat: number, lon: number): [Vec3, Vec3, Vec3] {
  const out = point(lat, lon);
  const east: Vec3 = [-Math.sin(lon * RAD), Math.cos(lon * RAD), 0];
  const north: Vec3 = [
    out[1] * east[2] - out[2] * east[1],
    out[2] * east[0] - out[0] * east[2],
    out[0] * east[1] - out[1] * east[0],
  ];
  return [east, north, out];
}

/** Shortest turn from one longitude to another, in degrees. */
export const turnBetween = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

/** Direction of the sun at a moment (low-precision formula of the Astronomical Almanac, good to about 0.01°). */
export function sunAt(date: Date): Vec3 {
  const days = date.getTime() / 86_400_000 - 10_957.5; // since 1 January 2000, 12:00 UTC
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const longitude = (280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude)) / RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / RAD;
  const siderealDegrees = (18.697374558 + 24.06570982441908 * days) * 15;
  return point(declination, ascension - siderealDegrees);
}

/** Order as in the About section: data-city on the labels, data-stop on the list. */
export const cities: Record<string, Vec3> = {
  ashgabat: point(37.95, 58.38),
  budapest: point(47.5, 19.04),
  ilmenau: point(50.68, 10.91),
  bremerhaven: point(53.55, 8.58),
};

export interface RoutePoint {
  at: Vec3;
  /** Number of finished legs plus the share of the current one. */
  leg: number;
}

/** Great-circle arcs between the cities, lifted a little off the ground. */
export function buildRoute(): RoutePoint[] {
  const stops = Object.values(cities);
  return stops.slice(1).flatMap((to, i) => {
    const from = stops[i];
    const angle = Math.acos(dot(from, to));
    const steps = Math.max(6, Math.round(angle * 60));
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps;
      const lift = 1 + Math.sin(Math.PI * t) * angle * 0.13;
      const a = (Math.sin((1 - t) * angle) / Math.sin(angle)) * lift;
      const b = (Math.sin(t * angle) / Math.sin(angle)) * lift;
      return { at: [from[0] * a + to[0] * b, from[1] * a + to[1] * b, from[2] * a + to[2] * b] as Vec3, leg: i + t };
    });
  });
}
