/** Entrypoint for /world/v2/ (V1 frame + skeleton). */
import './styles/frame.css';
import { BeatRunner } from './beat';
import { skeletonBeats, syncSkeletonScene } from './floors/skeleton';
import { FrameView } from './frame';
import { RailView } from './rail';
import { Scene } from './scene';
import { sayV2 } from './words';

document.title = sayV2('meta_title');

const app = document.getElementById('app');
if (app) {
  let runner: BeatRunner;
  const frame = new FrameView(app, {
    onRestart: () => runner.restart(),
    onToggleSound: () => runner.toggleSound(),
    onBack: () => runner.back(),
    onContinue: () => runner.next(),
    onDockEmptyClick: () => runner.live.nudge(),
  });
  frame.setMidLabel(sayV2('f0_meta'));

  const scene = new Scene(frame);
  const rail = new RailView(frame, () => {
    runner.jumpTo(skeletonBeats[0]!.id);
  });

  runner = new BeatRunner(skeletonBeats, frame, scene, rail, syncSkeletonScene);
  runner.start();
}
