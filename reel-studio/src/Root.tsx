import {Composition} from 'remotion';
import {TestReel, REEL_FRAMES} from './Reel';
import {CharacterSheet} from './CharacterSheet';
import {BucksReel, BUCKS_FRAMES} from './BucksReel';

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="TestReel"
    component={TestReel}
    durationInFrames={REEL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
  <Composition id="BucksReel" component={BucksReel} durationInFrames={BUCKS_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BucksSheet" component={CharacterSheet} durationInFrames={1} fps={30} width={1180} height={1460} />
  </>
);
