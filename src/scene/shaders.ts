/** Covers the whole window. */
export const screenVertex = `
layout(location = 0) in vec2 corner;
out vec2 uv;
void main() {
  uv = corner;
  gl_Position = vec4(corner, 0., 1.);
}`;

/**
 * The Earth. Each pixel follows its line of sight through the air and adds up the sunlight scattered towards the viewer
 * (Rayleigh and Mie scattering), so the blue edge and the orange sunrise come from the same few lines.
 * Lengths are in globe radii; the air is drawn thicker than it is.
 */
export const earthFragment = `
in vec2 uv;
out vec4 result;
uniform vec2 view, centre;
uniform float radius, alpha, sunrise, byDay, drift;
uniform vec3 sun;
uniform mat3 turn;
uniform sampler2D dayMap, lightMap, nearMap, cloudMap, reliefMap;

const float PI = 3.14159265;
const float HEIGHT = .0072;                       // scale height of the air
const float TOP = 1.042;                          // where the air ends
const vec3 AIR = vec3(.050, .118, .290) / HEIGHT; // blue scatters most
const float HAZE = .028 / HEIGHT;

float fall(float low, float high, float x) { return 1. - smoothstep(low, high, x); }

vec2 onMap(vec3 w) { return vec2(atan(w.y, w.x) / (2. * PI) + .5, .5 - asin(clamp(w.z, -1., 1.)) / PI); }

// amount of air from distance r upwards, for a sun at the given height
float airAbove(float r, float cosine) {
  float angle = degrees(acos(clamp(cosine, 0., 1.)));
  return HEIGHT * exp(-(r - 1.) / HEIGHT) / (cosine + .15 * pow(93.885 - angle, -1.253));
}

// amount of air between a point and the sun; it grows very fast behind the globe, which gives the shadow a soft edge
float airToSun(vec3 p) {
  float r = length(p), cosine = dot(p, sun) / r;
  if (cosine >= 0.) return airAbove(r, cosine);
  float lowest = max(r * sqrt(max(1. - cosine * cosine, 0.)), .93);
  return 2. * airAbove(lowest, 0.) - airAbove(r, -cosine);
}

void main() {
  vec2 p = (vec2(uv.x, -uv.y) * .5 + .5) * view;
  p = (p - centre) / radius * vec2(1., -1.);
  float r = length(p), pixel = max(fwidth(r), 1e-5);

  // Place on the map and its sharpness. Worked out for every pixel before anything branches: derivatives need that.
  vec3 normal = vec3(p / max(r, 1.), sqrt(max(1. - r * r, 0.)));
  vec3 world = turn * normal;
  vec2 at = onMap(world), shifted = vec2(fract(at.x + .5) - .5, at.y);
  vec2 ax = dFdx(at), sx = dFdx(shifted), ay = dFdy(at), sy = dFdy(shifted);
  vec2 gx = (dot(ax, ax) < dot(sx, sx) ? ax : sx) * .8; // the one without the jump at the date line
  vec2 gy = (dot(ay, ay) < dot(sy, sy) ? ay : sy) * .8;

  if (r > TOP + .25) { result = vec4(0.); return; }

  vec2 sunOnEdge = normalize(sun.xy + 1e-5) * (1. + sunrise);
  float behind = fall(-.35, .05, sun.z);
  float toSun = length(p - sunOnEdge);
  float cosine = mix(-sun.z, 1. - min(toSun * toSun * .9, 1.2), behind);

  vec3 air = vec3(0.), through = vec3(1.);
  if (r < TOP) {
    float near = sqrt(TOP * TOP - r * r), far = r < 1. ? sqrt(1. - r * r) : -near;
    float size = (near - far) / 14., passed = 0.;
    vec3 light = vec3(0.);
    for (int i = 0; i < 14; i++) {
      vec3 q = vec3(p, near - (float(i) + .5) * size);
      float density = exp(-(length(q) - 1.) / HEIGHT) * size;
      passed += density;
      light += density * exp(-(AIR + HAZE * 1.1) * (airToSun(q) + passed));
    }
    const float g = .80;
    float forward = min((1. - g * g) / (4. * PI * pow(1. + g * g - 2. * g * cosine, 1.5)), 2.2);
    air = light * AIR * .0597 * (1. + cosine * cosine) * mix(6., 9.5, smoothstep(.80, 1., r))
        + light * HAZE * forward * mix(4., 5.5, behind);
    through = exp(-(AIR * .5 + HAZE) * passed);
  }

  vec3 colour = air;
  float cover = 0.;
  if (r < 1. + pixel) {
    vec3 east = normalize(cross(vec3(0., 0., 1.), world) + 1e-5), north = cross(world, east), lamp = turn * sun;
    float height = textureGrad(reliefMap, at, gx, gy).r;
    vec2 step_ = vec2(1. / 2048., 1. / 1024.);
    float slopeEast = textureGrad(reliefMap, at + vec2(step_.x, 0.), gx, gy).r - textureGrad(reliefMap, at - vec2(step_.x, 0.), gx, gy).r;
    float slopeNorth = textureGrad(reliefMap, at - vec2(0., step_.y), gx, gy).r - textureGrad(reliefMap, at + vec2(0., step_.y), gx, gy).r;
    vec3 hillside = normalize(world - (east * slopeEast + north * slopeNorth) * 1.6);

    vec2 above = at + vec2(drift, 0.), towards = vec2(dot(lamp, east), -dot(lamp, north)) * .0014;
    float cloud = smoothstep(.04, .8, textureGrad(cloudMap, above, gx, gy).r);
    float cloudSide = textureGrad(cloudMap, above + towards, gx, gy).r;
    float cloudShadow = textureGrad(cloudMap, above + towards * 2., gx, gy).r;

    vec3 ground = pow(textureGrad(dayMap, at, gx, gy).rgb, vec3(2.2)) * 1.25;
    float water = smoothstep(.004, .05, ground.b - ground.r * 1.15) * step(height, .02);
    ground = mix(ground, ground * vec3(.42, .62, .75) + vec3(0., .004, .012), water);

    float level = dot(world, lamp);
    float lit = mix(max(dot(hillside, lamp), 0.), max(level, 0.), water) * smoothstep(-.02, .06, level);
    lit = mix(lit, .22 + .78 * lit, byDay);
    vec3 sunlight = exp(-(AIR * .5 + HAZE) * airAbove(1., max(level, 0.))) * vec3(3.3, 3.15, 3.0);
    float mirror = max(reflect(-sun, normal).z, 0.);
    float glint = water * (1. - cloud) * (pow(mirror, 40.) * .10 + pow(mirror, 320.) * .5) * step(0., level);
    vec3 surface = ground * lit * (1. - .55 * cloudShadow) + glint;
    vec3 white = vec3(.86) * (max(level, 0.) * .85 + .15 * smoothstep(-.05, .3, level)) * (1. - .42 * clamp(cloudSide * 1.3 - cloud * .35, 0., 1.));
    surface = mix(surface, white, cloud * .93) * sunlight;

    // city lights; Europe to Central Asia has its own, sharper map
    float dark = fall(-.14, .06, level) * (1. - byDay);
    vec2 nearAt = vec2((at.x * 360. - 160.) / 90., (at.y * 180. - 20.) / 45.);
    float inside = smoothstep(0., .04, nearAt.x) * fall(.96, 1., nearAt.x) * smoothstep(0., .06, nearAt.y) * fall(.94, 1., nearAt.y);
    float lamps = mix(textureGrad(lightMap, at, gx, gy).r, textureGrad(nearMap, nearAt, gx * 4., gy * 4.).r, inside);
    lamps = max(lamps - .07, 0.) / .93; // below this there is only compression noise
    lamps = lamps * lamps * 1.6 + lamps * .22;
    surface += dark * (vec3(1., .60, .26) * lamps * 1.5 * (1. - cloud * .75) + ground * vec3(.010, .016, .032) + cloud * vec3(.0022, .0032, .006));

    cover = fall(1. - pixel * .5, 1. + pixel * .5, r);
    colour = mix(air, surface * through + air, cover);
  }

  // the sun itself, cut off by the edge of the globe
  float risen = smoothstep(-.012, .014, sunrise) * behind;
  float disc = fall(.0070, .0125, toSun) * smoothstep(.999, 1.003, r) * behind;
  float glow = exp(-toSun * 30.) * 1.3 + exp(-toSun * 9.) * .10 + exp(-toSun * 3.6) * .009;
  colour += (vec3(1., .74, .44) * glow * (.25 + .75 * risen) * behind + vec3(12., 11., 9.) * disc) * fall(TOP + .02, TOP + .25, r);

  colour = pow(1. - exp(-colour * mix(1.25, 1.5, byDay)), vec3(1. / 2.2));
  float brightest = max(colour.r, max(colour.g, colour.b));
  float veil = mix(max(cover, brightest * .6), max(cover, fall(1., TOP, r) * brightest), byDay);
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 220.; // hides colour steps
  result = vec4(colour + grain * veil, veil) * alpha;
}`;

/** Day theme: flight above a sea of clouds, marched through a density made of noise and lit by the sun. */
export const cloudsFragment = `
in vec2 uv;
out vec4 result;
uniform float aspect, time, travel, hour, amount;
uniform int steps;

float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

float density(vec3 p, int octaves) {
  vec3 q = p * vec3(.85, 1.05, .85) + vec3(0., -time * .012, time * .008);
  float size = .5, sum = 0.;
  for (int i = 0; i < octaves; i++) { sum += size * noise(q); q = q * 2.13 + vec3(3.1, 1.7, 5.3); size *= .5; }
  float pile = smoothstep(.42, .86, noise(vec3(p.x * .34 + 2.7, 4., p.z * .30))); // some clouds pile up into towers
  float top = -.85 + 1.35 * pile;
  float needed = mix(.34, .60, smoothstep(-1.7, top, p.y)) + max(p.y - top, 0.) * .9;
  return clamp((sum - needed + amount) * 7.5, 0., 1.);
}

void main() {
  vec2 u = uv * vec2(aspect, 1.) * .5;
  vec3 eye = vec3(1.4, .42, time * .035 + travel * .35), ray = normalize(vec3(u.x, u.y + .10, 1.05));
  vec3 sun = normalize(vec3(-.42, mix(.42, .16, hour), .75));
  float facing = max(dot(ray, sun), 0.);
  vec3 low = mix(vec3(.88, .95, 1.), vec3(1., .88, .76), hour), high = mix(vec3(.34, .62, .93), vec3(.50, .60, .87), hour);
  vec3 warm = mix(vec3(1., .97, .88), vec3(1., .76, .5), hour);
  vec3 sky = mix(low, high, pow(clamp(ray.y * 1.7 + .02, 0., 1.), .62));
  sky = mix(sky, warm, clamp(pow(facing, 1400.) * 2. * smoothstep(.75, .95, hour) + pow(facing, 60.) * .32 + pow(facing, 8.) * .22, 0., 1.));

  vec3 colour = vec3(0.);
  float seen = 1., t = .3 + .16 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < steps; i++) {
    vec3 p = eye + ray * t;
    float gap = max(.07, .040 * t);
    if ((p.y > 1.2 && ray.y > 0.) || seen < .02 || t > 19.) break;
    float here = density(p, t < 6. ? 5 : 4);
    if (here > .01) {
      float between = 0.;
      for (int k = 1; k <= 4; k++) between += density(p + sun * .13 * float(k), 3);
      float open = exp(-between * .62) * .85 + .15 * smoothstep(-1.2, .4, p.y);
      vec3 shadow = mix(vec3(.62, .73, .89), vec3(.64, .60, .78), hour), bright = mix(vec3(1.), vec3(1., .89, .77), hour);
      vec3 shade = mix(mix(shadow, bright, clamp(open * 1.25, 0., 1.)), low, 1. - exp(-t * t * .0075)); // distance fades into the horizon
      float opacity = 1. - exp(-here * gap * 9.);
      colour += shade * opacity * seen;
      seen *= 1. - opacity;
    }
    t += gap;
  }
  result = vec4(min(colour + sky * seen, 1.), 1.);
}`;

/** Shows the clouds, drawn at a lower resolution, with a small blur that hides their grain. */
export const copyFragment = `
in vec2 uv;
out vec4 result;
uniform sampler2D map;
uniform vec2 texel;
void main() {
  vec2 p = uv * .5 + .5;
  vec3 sum = vec3(0.);
  for (int x = -1; x < 2; x++)
    for (int y = -1; y < 2; y++)
      sum += texture(map, p + vec2(x, y) * texel * .8).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
  result = vec4(sum / 16., 1.);
}`;

/** Small boxes in CSS pixels: sharp ones for stars and lines, soft ones for glows. */
export const dotsVertex = `
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 box;
layout(location = 2) in vec4 colour;
layout(location = 3) in vec2 kind;
uniform vec2 view;
uniform float ratio;
out vec2 offset;
out vec2 halfSize;
out vec4 tint;
flat out float soft;
void main() {
  halfSize = box.zw * .5 * ratio;
  offset = corner * (halfSize + 1.);
  tint = colour;
  soft = kind.x;
  float c = cos(kind.y), s = sin(kind.y);
  vec2 pixel = box.xy * ratio + mat2(c, s, -s, c) * offset;
  gl_Position = vec4(pixel / (view * ratio) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

export const dotsFragment = `
in vec2 offset;
in vec2 halfSize;
in vec4 tint;
flat in float soft;
out vec4 result;
void main() {
  vec2 edge = clamp(halfSize - abs(offset) + .5, 0., 1.);
  float r = dot(offset / halfSize, offset / halfSize);
  float a = (soft < .5 ? edge.x * edge.y : exp(-r * 4.5) * (1. - smoothstep(.5, 1., r))) * tint.a;
  result = vec4(tint.rgb * a, a * (soft < .5 ? 1. : .2));
}`;
