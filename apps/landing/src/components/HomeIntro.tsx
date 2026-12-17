import { IntroController } from './IntroController';
import { Logo } from './Logo';

/* Runs before the intro paints. It plays once per browser, the first time the home page opens
   (remembered in localStorage), and again whenever the URL has `?intro`, to show it off. Never
   under reduced motion (the theme script sets `motion-ok` only when motion is allowed). Without
   JavaScript nothing sets `intro-on`, so the veil never shows. */
const introScript = `(function(){var d=document.documentElement;if(!d.classList.contains('motion-ok'))return;
var k='tadween-intro',again=/[?&]intro(=|&|$)/.test(location.search);
try{if(localStorage.getItem(k)&&!again)return;localStorage.setItem(k,'1')}catch(e){}
d.classList.add('intro-on')})();`;

/** The home page's loading intro: on a veil over the page, the tidlly icon fades in, the
    wordmark comes in and a glow blooms behind them, all in CSS so it starts on first paint
    (landing.css, "Home intro"). Its handoff (lib/motion/intro.ts, started by IntroController)
    then fades the veil, glides the logo onto the bar's and cues the hero. The lockup is the
    bar's own logo, scaled up, so it lands on it exactly. Decorative: the page under it is
    already there for readers and crawlers. */
export function HomeIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: introScript }} />
      <div className="pz-intro" aria-hidden="true" data-intro>
        <div className="pz-intro-veil">
          <span className="pz-intro-glow" />
        </div>
        <div className="pz-intro-stage">
          <Logo className="pz-intro-logo" />
        </div>
        <IntroController />
      </div>
    </>
  );
}
