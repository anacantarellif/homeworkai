import './motion.css';
import type { PracticeType } from '../data';
import { Icon } from './ui';

// Short looping animation that shows what the student will do in each practice type.
export default function PracticeMotion({ type, paused }: { type: PracticeType; paused?: boolean }) {
  const cls = 'mo ' + (paused ? 'paused ' : '');
  switch (type) {
    case 'gapwrite':
      return (
        <div className={cls + 'mo-gapw'} aria-hidden="true">
          <span className="wave" /><span className="wave w2" />
          <div className="sent">She <span className="typed">goes</span> to work by bus.</div>
        </div>
      );
    case 'speaking':
      return (
        <div className={cls + 'mo-speak'} aria-hidden="true">
          <div className="q">What do you do on weekends?</div>
          <div className="mic"><span className="ring" /><Icon name="mic" size={16} /></div>
        </div>
      );
    case 'unscramble':
      return (
        <div className={cls + 'mo-uns'} aria-hidden="true">
          <div className="sent"><span className="slot s1">Nurses</span> <span className="slot s2">wear</span> <b>uniforms</b>.</div>
          <div className="chips"><span className="pill p1">wear</span><span className="pill p2">Nurses</span><span className="pill">sadly</span></div>
        </div>
      );
    case 'writing':
      return (
        <div className={cls + 'mo-write'} aria-hidden="true">
          <div className="q">Write about your weekend.</div>
          <div className="paper"><span className="typing">On Saturday I went to the beach…</span></div>
        </div>
      );
    case 'gap':
      return (
        <div className={cls + 'mo-gap'} aria-hidden="true">
          <div className="sent">She <span className="slot"><b>goes</b></span> to work by bus.</div>
          <div className="chips"><span className="pill">go</span><span className="pill fly">goes</span><span className="pill">going</span></div>
        </div>
      );
    case 'mc':
      return (
        <div className={cls + 'mo-mc'} aria-hidden="true">
          <div className="q">Where do you board?</div>
          <div className="opts">
            <div className="o">at the hotel</div>
            <div className="o o2">at the gate <span className="ok">✓</span></div>
            <div className="o">at the taxi rank</div>
          </div>
        </div>
      );
    case 'dictation':
      return (
        <div className={cls + 'mo-dict'} aria-hidden="true">
          <span className="wave" /><span className="wave w2" />
          <span className="spk"><Icon name="sound" size={18} /></span>
          <div className="typed"><span>I get up at seven o’clock.</span></div>
        </div>
      );
    case 'tf':
      return (
        <div className={cls + 'mo-tf'} aria-hidden="true">
          <div className="st">“Jet lag” is tiredness after a long flight.</div>
          <div className="btns"><span className="pill t">True</span><span className="pill">False</span></div>
        </div>
      );
    case 'vocab':
      return (
        <div className={cls + 'mo-vocab'} aria-hidden="true">
          <div className="card"><div className="inner">
            <div className="face front">luggage</div>
            <div className="face back">the bags you take on a trip</div>
          </div></div>
        </div>
      );
    case 'presentation':
      return (
        <div className={cls + 'mo-pres'} aria-hidden="true">
          <span className="emo">🧳</span>
          <span className="word">luggage</span>
          <span className="ex">“My luggage is very heavy.”</span>
        </div>
      );
    case 'pronunciation':
      return (
        <div className={cls + 'mo-pron'} aria-hidden="true">
          <span className="sent">“I would like a window seat.”</span>
          <span className="mic"><Icon name="mic" size={18} /></span>
          <span className="bars"><i /><i /><i /><i /><i /><i /><i /></span>
          <span className="res ok">✓ Great pronunciation!</span>
        </div>
      );
  }
}
