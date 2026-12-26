import { firstPictureForApple, isApple } from '../homeScreen';
import { copyCode } from './savePaper';
import type { Paper } from './settings';

/**
 * How the game gets onto the home screen where the page may not do it by itself: on an iPhone, and in the browsers that only
 * have it in their menu. On an iPhone what stands on the home screen is a browser of its own, which knows nothing of what
 * was done in Safari: so the save code goes first.
 */
export const homePaper: Paper = {
  title: () => 'On the home screen',
  html() {
    void firstPictureForApple();
    const code = (then: string) => `<li>Copy your save code${then}<button class="quiet" data-act="set" data-with="press:copy">Copy the save code</button></li>`;
    return isApple
      ? `<ol>${code(': over there the garage begins empty.')}<li>Press <b>Share</b> in the browser, the square with an arrow in it, and there <b>Add to Home Screen</b>.</li><li>Open the game from its picture, come to these settings and put the code in under <b>Save code</b>.</li></ol>`
      : `<ol><li>Open the menu of the browser, the three dots.</li><li>Choose <b>Add to Home screen</b>, or <b>Install</b>.</li><li>Open the game from its picture. What you have done is there as well.</li></ol>`;
  },
  press: (what, card) => what === 'copy' && copyCode(card),
};
