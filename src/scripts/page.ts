/** Runs on every page after the text is there: fades sections in and starts the scene. */
import { mountScene } from '../scene';

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('.rise').forEach((element) => observer.observe(element));
document.documentElement.classList.add('reveal');

mountScene();
