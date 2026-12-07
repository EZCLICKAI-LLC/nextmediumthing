import {AbsoluteFill, Img, staticFile} from 'remotion';
import {bodySvg, earSvg, EXPRESSIONS, headSvg, legSvg, tailSvg} from './character/bucksSvg';

const url = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const Layer: React.FC<{svg: string}> = ({svg}) => <img src={url(svg)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;

const Rig: React.FC<{expr: (typeof EXPRESSIONS)[number]}> = ({expr}) => (
  <>
    <Layer svg={tailSvg()} />
    <Layer svg={legSvg('hindFar')} />
    <Layer svg={legSvg('frontFar')} />
    <Layer svg={legSvg('hindNear')} />
    <Layer svg={legSvg('frontNear')} />
    <Layer svg={bodySvg()} />
    <Layer svg={headSvg(expr)} />
    <Layer svg={earSvg('L')} />
    <Layer svg={earSvg('R')} />
  </>
);

/** flat check of the puppet: the user's model next to the rig, then every expression */
export const CharacterSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#7fb0e0', flexDirection: 'row', flexWrap: 'wrap', padding: 20, gap: 12, alignContent: 'flex-start'}}>
    <div style={{position: 'relative', width: 560, height: 560, overflow: 'hidden', borderRadius: 16}}>
      <Img src={staticFile('bucks-model.png')} style={{position: 'absolute', width: 620, left: 70, top: -440}} />
    </div>
    <div style={{position: 'relative', width: 560, height: 560, background: 'rgba(255,255,255,0.15)', borderRadius: 16}}>
      <Rig expr="happy" />
    </div>
    {EXPRESSIONS.map((e) => (
      <div key={e} style={{position: 'relative', width: 270, height: 270, background: 'rgba(255,255,255,0.15)', borderRadius: 16}}>
        <Rig expr={e} />
        <div style={{position: 'absolute', bottom: 4, width: '100%', textAlign: 'center', font: '700 22px sans-serif', color: '#fff'}}>{e}</div>
      </div>
    ))}
  </AbsoluteFill>
);
