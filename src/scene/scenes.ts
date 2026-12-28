/** Where the camera is in each section. A section names its shot with data-shot; scrolling moves from one shot to the next. */
export interface Shot {
  /** Middle of the globe as a share of the window, and its radius as a share of the window height. */
  x: number;
  y: number;
  radius: number;
  /** Visibility of the globe at night and by day. */
  night: number;
  day: number;
  /** Place in the middle of the globe. */
  lat: number;
  lon: number;
  /** Direction of the sun as seen by the camera (right, up, towards the viewer), or where it really is now. */
  sun: [number, number, number] | 'now';
  /** Height of the sun over the edge of the globe while it stands behind it. */
  sunrise: number;
  /** 1 shows the route between the four cities. */
  route: number;
  /** Day theme: hour from morning (0) to evening (1), and the amount of cloud. */
  hour: number;
  clouds: number;
}

const base: Shot = {
  x: 0.5, y: 0.5, radius: 0.5, night: 1, day: 0, lat: 20, lon: 10, sun: [-0.6, 0.4, 0.6], sunrise: -0.05, route: 0, hour: 0, clouds: 0,
};

const shots: Record<string, Partial<Shot> & { phone?: Partial<Shot> }> = {
  hero: { y: 2, radius: 1.32, lat: -6, lon: 14, sun: [0.12, 0.215, -0.97], sunrise: 0.01, clouds: -0.03, phone: { y: 1.62, radius: 0.82 } },
  highlights: { x: 0.62, y: 1.85, radius: 1.2, lat: 0, lon: -10, sun: [0.42, 0.4, -0.8], sunrise: -0.03, hour: 0.05, clouds: -0.03 },
  work: { x: 1.02, y: 0.62, radius: 0.52, night: 0.85, lat: 12, lon: -40, sun: [0.86, 0.35, 0.12], hour: 0.15, clouds: -0.04, phone: { x: 1.05, radius: 0.3 } },
  experience: { x: 1.04, y: 0.72, radius: 0.58, night: 0.85, lat: 14, lon: -100, sun: [0.8, 0.45, 0.05], hour: 0.3, clouds: -0.04, phone: { x: 1.05, y: 0.7, radius: 0.32 } },
  openSource: { x: 0.95, y: 0.3, radius: 0.24, night: 0.9, lat: 10, lon: 130, sun: [-0.6, 0.45, 0.5], hour: 0.4, clouds: -0.05, phone: { x: 0.9, y: 0.25, radius: 0.14 } },
  about: { x: 0.76, y: 0.53, radius: 0.4, day: 1, lat: 40, lon: 30, sun: 'now', route: 1, hour: 0.5, clouds: -0.07, phone: { x: 0.5, y: 0.46, radius: 0.21 } },
  skills: { x: 1.02, y: 0.95, radius: 0.55, night: 0.85, lat: 20, lon: 80, sun: [0.8, 0.5, 0.05], hour: 0.65, clouds: -0.05 },
  contact: { y: 1.95, radius: 1.25, lat: -4, lon: 10, sun: [0.12, 0.215, -0.97], sunrise: 0, hour: 0.85, clouds: -0.04, phone: { y: 1.6, radius: 0.8 } },
  ending: { y: 1.82, radius: 1.25, lat: -4, lon: 16, sun: [0.05, 0.24, -0.97], sunrise: 0.022, hour: 1, clouds: -0.04, phone: { y: 1.5, radius: 0.85 } },
  /** Pages with long text: one low, still picture. */
  reading: { x: 0.62, y: 2.12, radius: 1.28, night: 0.9, lat: -6, lon: 14, sun: [0.12, 0.215, -0.97], sunrise: 0.002, clouds: -0.06, phone: { y: 1.75, radius: 0.85 } },
  lost: { x: 0.72, radius: 0.17, day: 1, lat: 10, lon: 14, sun: [0.14, 0.2, -0.97], sunrise: 0.03, clouds: -0.06, phone: { x: 0.5, y: 0.26, radius: 0.1 } },
};

export function shotFor(name: string | undefined, phone: boolean): Shot {
  const { phone: onPhone, ...shot } = shots[name ?? ''] ?? shots.reading;
  return { ...base, ...shot, ...(phone ? onPhone : {}) };
}
