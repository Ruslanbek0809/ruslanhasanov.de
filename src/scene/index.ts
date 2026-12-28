/**
 * The scene behind the page: a quiet star field and one Earth, or by day a sky with a few clouds.
 * One canvas in plain WebGL2. If anything fails, the canvas goes away and the page stays complete without it.
 */
import clouds from '../assets/maps/clouds.webp?url';
import cloudsSmall from '../assets/maps/clouds-small.webp?url';
import dayMap from '../assets/maps/day.webp?url';
import daySmall from '../assets/maps/day-small.webp?url';
import lights from '../assets/maps/lights.webp?url';
import lightsEurope from '../assets/maps/lights-europe.webp?url';
import lightsEuropeSmall from '../assets/maps/lights-europe-small.webp?url';
import relief from '../assets/maps/relief.webp?url';
import { createProgram, Dots } from './gl';
import { axes, buildRoute, cities, dot, normalize, sunAt, turnBetween, type Vec3 } from './globe';
import { cloudsFragment, copyFragment, dotsFragment, dotsVertex, earthFragment, screenVertex } from './shaders';
import { shotFor, type Shot } from './scenes';
import { createStars, type Star } from './stars';

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (low: number, high: number, v: number) => {
  const t = clamp((v - low) / (high - low));
  return t * t * (3 - 2 * t);
};

const NIGHT_SKY = [0.022, 0.032, 0.062];
const ROUTE_BY_NIGHT = [1, 0.88, 0.62];
const ROUTE_BY_DAY = [0.72, 0.22, 0.02];
const MAP_UNIFORMS = ['dayMap', 'lightMap', 'nearMap', 'cloudMap', 'reliefMap'];

export function startScene(canvas: HTMLCanvasElement) {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const prefersLight = matchMedia('(prefers-color-scheme: light)');
  const isDay = () => (root.dataset.theme ? root.dataset.theme === 'light' : prefersLight.matches);

  let request = 0;
  let failed = false;
  /** On <html>: `scene` allows the long, animated layout, `still-scene` shows one still picture on the short one,
   *  `no-scene` swaps the canvas for a photo of it. */
  const fail = () => {
    failed = true;
    cancelAnimationFrame(request);
    root.classList.remove('scene', 'still-scene', 'live-globe');
    root.classList.add('no-scene');
    document.querySelectorAll<HTMLElement>('[data-city]').forEach((label) => label.style.removeProperty('opacity'));
  };

  const context = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!context) return fail();
  const gl: WebGL2RenderingContext = context;
  canvas.addEventListener('webglcontextlost', fail);

  const screen = (fragment: string) => createProgram(gl, screenVertex, fragment);
  const programs = { earth: screen(earthFragment), clouds: screen(cloudsFragment), copy: screen(copyFragment) };
  const dots = new Dots(gl, createProgram(gl, dotsVertex, dotsFragment));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ---- size ---- */
  const cloudBuffer = gl.createFramebuffer();
  const cloudPicture = gl.createTexture();
  let phone = false;
  let [width, height, ratio] = [0, 0, 1];
  let [cloudWidth, cloudHeight] = [1, 1];
  let cloudsStale = true;
  /** 1 is full sharpness; lower values draw fewer pixels on slow graphics chips. */
  let quality = 1;
  let stars: Star[] = [];
  let sections: { top: number; shot: Shot }[] = [];
  const about = document.querySelector<HTMLElement>('[data-route]');
  const stackedRoute = matchMedia('(max-width: 1024px), (orientation: portrait)');
  let route = { top: 0, height: 1, headingTop: 0 };

  /** Page positions change only with the layout, so they are read here and not in every frame. */
  function measure() {
    about?.classList.toggle('stacked', stackedRoute.matches);
    const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
    sections = [...document.querySelectorAll<HTMLElement>('[data-shot]')].map((el) => ({
      top: top(el),
      shot: shotFor(el.dataset.shot, el === about ? stackedRoute.matches : phone),
    }));
    if (about) route = { top: top(about), height: about.offsetHeight, headingTop: top(about.querySelector('h2') ?? about) };
  }

  function resize() {
    phone = narrow.matches;
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    ratio = Math.min(devicePixelRatio || 1, quality > 0.7 ? 2 : quality > 0.45 ? 1.4 : 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const share = (phone ? 0.45 : 0.6) * quality;
    cloudWidth = Math.round(width * share);
    cloudHeight = Math.round(height * share);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, cloudPicture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cloudWidth, cloudHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cloudBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cloudPicture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    cloudsStale = true;
    stars = createStars(width, height);
    measure();
  }

  /* ---- maps ---- */
  let mapsAsked = false;
  let mapsReady = 0;
  function loadMaps() {
    mapsAsked = true;
    const small = phone || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
    const files = small ? [daySmall, lights, lightsEuropeSmall, cloudsSmall, relief] : [dayMap, lights, lightsEurope, clouds, relief];
    const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
    files.forEach((file, i) => {
      const image = new Image();
      image.onerror = fail;
      image.onload = () => {
        if (failed) return;
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        if (i === 0) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 2 ? gl.CLAMP_TO_EDGE : gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (sharper) gl.texParameterf(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        mapsReady++;
        if (mapsReady === files.length && calm.matches) draw(0);
      };
      image.src = file;
    });
  }

  /* ---- pointer ---- */
  const pointer = { x: 0, y: 0, active: false };
  let lastInput = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    Object.assign(pointer, { x: e.clientX, y: e.clientY, active: true });
    lastInput = performance.now();
  }, { passive: true });
  document.addEventListener('pointerleave', () => (pointer.active = false));
  addEventListener('scroll', () => (lastInput = performance.now()), { passive: true });

  /* ---- one frame ---- */
  const arcs = buildRoute();
  const stops = Object.values(cities);
  const names = Object.keys(cities);
  const labels = names.map((name) => document.querySelector<HTMLElement>(`[data-city="${name}"]`));
  const listed = names.map((name) => document.querySelector<HTMLElement>(`[data-stop="${name}"]`));
  let labelsShown = true;

  let clock = 20;
  let tick = 0;
  let scroll = scrollY;
  /** Position between the shots: 2.5 is halfway from the third to the fourth. */
  let position = 0;
  let progress = 0;
  let appeared = 0;
  let dawn = calm.matches ? 1 : 0;

  function positionFor(scrolled: number) {
    const reading = scrolled + height * 0.55;
    let result = 0;
    for (let i = 1; i < sections.length; i++) {
      const share = smooth(-0.5 * height, 0.5 * height, reading - sections[i].top);
      if (share <= 0) break;
      result = i - 1 + share;
    }
    return result;
  }

  function drawClouds(hour: number, amount: number, still: boolean) {
    if (cloudsStale || tick % 2 || still) { // they drift slowly: every second frame is enough
      cloudsStale = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, cloudBuffer);
      gl.viewport(0, 0, cloudWidth, cloudHeight);
      gl.disable(gl.BLEND);
      programs.clouds.use();
      const { uniform } = programs.clouds;
      gl.uniform1f(uniform.aspect, width / height);
      gl.uniform1f(uniform.time, clock);
      gl.uniform1f(uniform.travel, still ? 0 : scroll / height);
      gl.uniform1f(uniform.hour, hour);
      gl.uniform1f(uniform.amount, amount);
      gl.uniform1i(uniform.steps, quality > 0.7 && !phone ? 84 : 52);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    programs.copy.use();
    gl.uniform1i(programs.copy.uniform.map, 0);
    gl.uniform2f(programs.copy.uniform.texel, 1 / cloudWidth, 1 / cloudHeight);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
  }

  function drawStars(still: boolean, ease: (speed: number) => number) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(NIGHT_SKY[0], NIGHT_SKY[1], NIGHT_SKY[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const span = height + 20;
    for (const star of stars) {
      const moved = still ? 0 : scroll * (0.03 + star.depth * 0.22); // near stars move more than far ones
      const x = star.x * width;
      const y = ((((star.y * span - moved) % span) + span) % span) - 10;
      const distance = Math.hypot(x - pointer.x, y - pointer.y);
      const wanted = pointer.active ? Math.exp(-(distance * distance) / 6500) : 0;
      star.glow += (wanted - star.glow) * ease(wanted > star.glow ? 9 : 2.2);
      const alpha = Math.min(1, star.alpha * (1 - star.twinkle + star.twinkle * Math.sin(clock * star.speed + star.phase)) + star.glow * 0.6);
      if (star.glow > 0.04) dots.add(x, y, 20, 20, star.colour, star.glow * 0.55, true);
      if (star.cross) {
        dots.add(x, y, 7, 1.6, star.colour, alpha * 0.75);
        dots.add(x, y, 1.6, 7, star.colour, alpha * 0.75);
      } else dots.add(x, y, star.size, star.size, star.colour, alpha);
    }
    dots.flush(width, height, ratio);
  }

  function draw(seconds: number) {
    const still = calm.matches;
    const day = isDay();
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-seconds * speed));
    if (!mapsAsked) {
      const needsEarth = !day || (still ? sections[0].shot.day > 0 : sections.some(({ shot }) => shot.day > 0));
      if (needsEarth) loadMaps();
    }
    clock += seconds;
    tick++;
    scroll += (scrollY - scroll) * ease(8);
    position = still ? 0 : position + (positionFor(scroll) - position) * ease(4.5);
    if (mapsAsked && mapsReady === MAP_UNIFORMS.length) {
      appeared += (1 - appeared) * ease(1.8);
      dawn = Math.min(1, dawn + seconds / 3.4);
    }

    const index = Math.min(Math.floor(position), sections.length - 1);
    const a = sections[index].shot;
    const b = sections[Math.min(index + 1, sections.length - 1)].shot;
    const share = clamp(position - index);
    const at = (key: 'x' | 'y' | 'radius' | 'night' | 'day' | 'lat' | 'sunrise' | 'route' | 'hour' | 'clouds') => mix(a[key], b[key], share);

    gl.bindVertexArray(dots.vao);
    if (day) drawClouds(at('hour'), at('clouds'), still);
    else {
      cloudsStale = true;
      drawStars(still, ease);
    }

    /* Earth */
    const radius = at('radius') * height;
    const [cx, cy] = [at('x') * width, at('y') * height];
    const alpha = at(day ? 'day' : 'night') * appeared;
    const camera = axes(at('lat'), a.lon + turnBetween(a.lon, b.lon) * share + (still ? 0 : clock * 0.1));
    const real = sunAt(new Date());
    const seen = (shot: Shot): Vec3 => (shot.sun === 'now' ? [dot(real, camera[0]), dot(real, camera[1]), dot(real, camera[2])] : normalize(shot.sun));
    const [sunA, sunB] = [seen(a), seen(b)];
    const sun = day ? normalize([-0.45, 0.5, 0.74]) : normalize([mix(sunA[0], sunB[0], share), mix(sunA[1], sunB[1], share), mix(sunA[2], sunB[2], share)]);
    root.classList.toggle('live-globe', !day && !still);
    if (alpha > 0.01) {
      programs.earth.use();
      const { uniform } = programs.earth;
      gl.uniform2f(uniform.view, width, height);
      gl.uniform2f(uniform.centre, cx, cy);
      gl.uniform1f(uniform.radius, radius);
      gl.uniform1f(uniform.alpha, alpha);
      gl.uniform1f(uniform.sunrise, at('sunrise') - (1 - smooth(0, 1, dawn)) * 0.09);
      gl.uniform1f(uniform.byDay, day ? 1 : 0);
      gl.uniform1f(uniform.drift, clock * 0.00012);
      gl.uniform3f(uniform.sun, ...sun);
      gl.uniformMatrix3fv(uniform.turn, false, camera.flat());
      MAP_UNIFORMS.forEach((name, i) => gl.uniform1i(uniform[name], i + 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (about) drawRoute(cx, cy, radius, camera, at('route') * alpha, day, still, ease);
  }

  /** The route is drawn city by city while the About section passes. */
  function drawRoute(cx: number, cy: number, radius: number, camera: [Vec3, Vec3, Vec3], shown: number, day: boolean, still: boolean, ease: (speed: number) => number) {
    const top = route.top - scrollY;
    const passed = stackedRoute.matches ? (height * 0.55 - top) / (height * 0.45) : (height * 0.4 - top) / Math.max(1, route.height - height * 0.8);
    const goal = still ? 0 : clamp(passed) * (stops.length - 1);
    progress += (goal - progress) * ease(5);
    if (Math.abs(goal - progress) < 0.002) progress = goal;

    // In the stacked layout the text moves over the globe: the labels leave before it arrives
    const free = stackedRoute.matches && !still ? smooth(0.52, 0.66, (route.headingTop - scrollY) / height) : 1;
    const visible = still ? 0 : smooth(0.6, 0.98, shown) * free;
    const place = (p: Vec3) => [cx + dot(p, camera[0]) * radius, cy - dot(p, camera[1]) * radius];
    const reached = (i: number) => smooth(i - 0.06, i + 0.02, progress + 0.02);
    if (visible > 0.01) {
      const colour = day ? ROUTE_BY_DAY : ROUTE_BY_NIGHT;
      for (let i = 1; i < arcs.length; i++)
        if (arcs[i].leg <= progress && arcs[i].leg > arcs[i - 1].leg) dots.line(place(arcs[i - 1].at), place(arcs[i].at), colour, visible);
      stops.forEach((stop, i) => {
        const [x, y] = place(stop);
        dots.add(x, y, 7, 7, colour, visible * reached(i));
      });
      dots.flush(width, height, ratio);
    }
    if (visible > 0.01 || labelsShown) {
      labelsShown = visible > 0.01;
      labels.forEach((label, i) => {
        if (!label) return;
        const [x, y] = place(stops[i]);
        label.style.opacity = (visible * reached(i)).toFixed(3);
        label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${label.dataset.side})`;
      });
    }
    listed.forEach((item, i) => item?.classList.toggle('on', still || progress > i - 0.05));
  }

  /* ---- loop ---- */
  let before = 0;
  let pace = 0.016; // running average of the seconds per frame
  let limit = 0.024; // slower than this counts as slow
  let steady = 0;
  let raises = 0;
  let trial: { seconds: number; quality: number; pace: number } | null = null;
  let skip = false;

  function setQuality(value: number) {
    quality = Math.min(1, value);
    steady = 0;
    resize();
  }

  /** Draws fewer pixels when frames are slow, and takes that back when it did not help: then the screen itself is capped, as in Low Power Mode. */
  function adjustQuality(seconds: number) {
    pace = mix(pace, seconds, 0.04);
    if (trial) {
      trial.seconds += seconds;
      if (trial.seconds < 2) return;
      if (pace > trial.pace * 0.85) {
        limit = pace * 1.25;
        setQuality(trial.quality);
      }
      trial = null;
    } else if (pace > limit && quality > 0.35 && clock > 23) {
      trial = { seconds: 0, quality, pace };
      setQuality(quality * 0.72);
    } else if (quality < 1 && pace < limit * 0.73 && raises < 3) {
      steady += seconds;
      if (steady > 4) {
        raises++;
        setQuality(quality / 0.72);
      }
    } else steady = 0;
  }

  function frame(now: number) {
    request = requestAnimationFrame(frame);
    const resting = now - lastInput > 1500 && (isDay() || dawn === 1);
    if (resting && (skip = !skip)) return; // nobody scrolls or points: every second frame is enough
    const seconds = before ? Math.min((now - before) / 1000, 0.05) : 0.016;
    before = now;
    if (!resting) adjustQuality(seconds);
    draw(seconds);
  }

  /** Runs one loop at a time. In a hidden tab the browser holds the frame back until the tab is shown. */
  function start() {
    cancelAnimationFrame(request);
    before = 0;
    if (failed) return;
    root.classList.toggle('scene', !calm.matches);
    root.classList.toggle('still-scene', calm.matches);
    measure();
    if (calm.matches) draw(0);
    else request = requestAnimationFrame(frame);
  }

  function redraw() {
    if (failed) return;
    if (calm.matches) draw(0);
  }

  addEventListener('resize', () => {
    if (failed) return;
    resize();
    draw(0); // a new size empties the canvas
  });
  new ResizeObserver(() => !failed && measure()).observe(document.body);
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', start);
  prefersLight.addEventListener('change', redraw);
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  resize();
  start();
}

/** Starts the scene and falls back to the page without it when the graphics chip refuses. */
export function mountScene() {
  const canvas = document.querySelector<HTMLCanvasElement>('#sky');
  if (!canvas) return;
  try {
    startScene(canvas);
  } catch (error) {
    console.error(error);
    document.documentElement.classList.remove('scene', 'still-scene', 'live-globe');
    document.documentElement.classList.add('no-scene');
  }
}
