/** App entrypoint: builds shell, mounts HUD + SVG stage + Slideshow, starts from ?slide= or c0_title. */
import './styles/base.css';
import { c0Slides } from './chapters/c0';
import { c1Slides } from './chapters/c1';
import { c2Slides } from './chapters/c2';
import { c3Slides } from './chapters/c3';
import { c4Slides } from './chapters/c4';
import { c5Slides } from './chapters/c5';
import { c6Slides } from './chapters/c6';
import { c7Slides } from './chapters/c7';
import { c8Slides } from './chapters/c8';
import { c9Slides } from './chapters/c9';
import { words } from './content/words.en';
import { svgEl } from './draw/sketch';
import { Slideshow } from './engine/slideshow';
import { Stage } from './engine/stage';
import { HudView } from './ui/hud';

document.title = words.meta_title;
document
  .querySelector('meta[name="description"]')
  ?.setAttribute('content', words.meta_description);

const root = document.getElementById('app');
if (root) {
  const shell = document.createElement('main');
  shell.className = 'app-shell';

  const topWords = document.createElement('div');
  topWords.className = 'words-area words-top';
  topWords.setAttribute('aria-live', 'polite');

  const stageWrap = document.createElement('div');
  stageWrap.className = 'stage-wrap';
  const stageSvg = svgEl('svg', { class: 'stage-svg' });
  stageWrap.appendChild(stageSvg);

  const bottomWords = document.createElement('div');
  bottomWords.className = 'words-area words-bottom';
  bottomWords.setAttribute('aria-live', 'polite');

  const controlsArea = document.createElement('div');
  controlsArea.className = 'controls-area';

  const afterWords = document.createElement('div');
  afterWords.className = 'words-area words-after';
  afterWords.setAttribute('aria-live', 'polite');

  const nextRow = document.createElement('div');
  nextRow.className = 'next-row';

  let show: Slideshow;
  const hud = new HudView((chapter) => show.jump(chapter));

  shell.append(
    hud.topBar,
    topWords,
    stageWrap,
    bottomWords,
    controlsArea,
    afterWords,
    nextRow,
    hud.bottomHud,
  );
  root.appendChild(shell);

  const stage = new Stage(stageSvg);
  const allSlides = [
    ...c0Slides,
    ...c1Slides,
    ...c2Slides,
    ...c3Slides,
    ...c4Slides,
    ...c5Slides,
    ...c6Slides,
    ...c7Slides,
    ...c8Slides,
    ...c9Slides,
  ];

  show = new Slideshow(allSlides, stage, topWords, bottomWords, controlsArea, afterWords, nextRow, hud);
  show.start();
}
