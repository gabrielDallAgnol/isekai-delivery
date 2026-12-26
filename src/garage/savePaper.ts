import { replaceAll, setAside, allKept, type Kept } from '../safe';
import { wantsTouch } from '../input';
import { yen } from './goods';
import { codeOf, holds, readCode, when } from './saveCode';
import type { Card, Paper } from './settings';

/**
 * The page behind "Save code": all that has been done as a text to copy, and a box to put one in from another phone. What is
 * in a code is shown beside what is here before it takes its place; and what was here is set aside and can be had back, by
 * the same page, as often as one likes.
 */
let code = '';
/** What is being looked at before it takes the place of what is here; `back`: it is the one that was set aside. */
let found: { kept: Kept; back: boolean } | null = null;
let wrong = '';

/** Into the clipboard, or, where a page may not, marked in a box, so that it can be copied by hand. */
export async function copyCode({ el, say }: Card): Promise<void> {
  const text = codeOf();
  try {
    await navigator.clipboard.writeText(text);
    return say('The code is copied', true);
  } catch {
    // (Not allowed in some frames, and not without a lock in the address.)
  }
  const box = el.querySelector<HTMLTextAreaElement>('#g-code') ?? document.body.appendChild(Object.assign(document.createElement('textarea'), { value: text }));
  const own = box.parentElement === document.body;
  box.value = text;
  box.focus();
  box.select();
  let done = false;
  try {
    done = document.execCommand('copy');
  } catch {
    // (Then it stands there marked.)
  }
  if (own) box.remove();
  say(done ? 'The code is copied' : own ? 'Copy it under Save code' : 'It is marked: copy it by hand', done);
}

const thisPhone = (): string => {
  const [has, here] = [holds(found!.kept), holds(allKept())];
  // (What there is none of on either side is left out: on a phone held sideways the paper is low.)
  const row = (title: string, read: (h: typeof has) => string | number) => (!read(has) && !read(here) ? '' : `<tr><td>${title}</td><td>${read(has)}</td><td>${read(here)}</td></tr>`);
  return `<table class="held"><tr><th></th><th>${found!.back ? 'Before' : 'In the code'}</th><th>Here now</th></tr>${row('Money', (h) => yen(h.money))}${row('Loads brought home', (h) => h.loads)}${row('Different deliveries', (h) => h.jobs)}${row('Parts for the car', (h) => h.parts)}${row('Things for the garage', (h) => h.things)}${row('Places found', (h) => h.found)}${row('Marks on the timed roads', (h) => h.marks)}</table>`;
};

export const savePaper: Paper = {
  title: () => (found ? (found.back ? 'The one from before' : 'In this code') : 'Save code'),
  html() {
    if (found) return `<p class="set-says">${found.back ? 'As it was' : 'Made'} ${when(found.kept.at)}. What is here now is set aside, and you can change back.</p>${thisPhone()}`;
    const before = setAside();
    return `<h3>Take it with you</h3><p class="set-says">This text is all that you have done and own. Send it to yourself.</p>
      <textarea id="g-code" readonly aria-label="Your save code">${(code ||= codeOf())}</textarea>
      <div class="two-of"><button class="quiet" data-act="set" data-with="press:copy">Copy</button>${'share' in navigator ? '<button class="quiet" data-act="set" data-with="press:send">Send</button>' : ''}</div>
      <h3>Put one in</h3><p class="set-says">From another phone. You see what is in it first.</p>
      <textarea id="g-given" placeholder="Paste a code here" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="A save code from elsewhere"></textarea>
      <div id="g-wrong" class="wrong" role="status">${wrong}</div>
      <div class="two-of">${navigator.clipboard && 'readText' in navigator.clipboard ? '<button class="quiet" data-act="set" data-with="press:paste">Paste</button>' : ''}<button class="quiet" data-act="set" data-with="press:look">See what is in it</button></div>
      ${before ? `<h3>Before the last code</h3><p class="set-says">What was here until then is still there, as it was ${when(before.at)}.</p><button class="quiet" style="width:100%" data-act="set" data-with="press:before">See it</button>` : ''}`;
  },
  foot: () => (found ? `<button class="main" data-act="set" data-with="press:take">${found.back ? 'Change back to it' : 'Play on with this one'}</button><button class="plain" data-act="back">Leave all as it is</button>` : ''),
  back() {
    const was = found;
    found = null;
    // (The code is made anew when the page is opened the next time.)
    code = wrong = '';
    return !!was;
  },
  async press(what, card) {
    const { el, again, say } = card;
    const given = el.querySelector<HTMLTextAreaElement>('#g-given');
    const look = (text: string) => {
      const read = readCode(text);
      if (typeof read !== 'string') return (found = { kept: read, back: false }), again();
      // (Written there by hand: the page is not written anew, and what was pasted stays to be put right.)
      const at = el.querySelector('#g-wrong');
      if (at) (at.textContent = read), at.scrollIntoView({ block: 'nearest' });
    };
    if (what === 'copy') return copyCode(card);
    if (what === 'send') return navigator.share({ text: codeOf() }).catch(() => {});
    if (what === 'look') return look(given?.value ?? '');
    if (what === 'paste') {
      try {
        const text = await navigator.clipboard.readText();
        if (given) given.value = text;
        return look(text);
      } catch {
        given?.focus();
        return say(wantsTouch() ? 'Hold a finger on the box, and paste' : 'Paste it into the box yourself');
      }
    }
    if (what === 'before') {
      const kept = setAside();
      if (kept) (found = { kept, back: true }), again();
    } else if (what === 'take' && found) {
      const { kept } = found;
      if (!(await replaceAll(kept))) return say('This browser has no room to keep both');
      // The page begins again with it: everything reads what it knows as it opens. (`fresh` would begin with nothing.)
      const to = new URL(location.href);
      to.searchParams.delete('fresh');
      if (to.href === location.href) location.reload();
      else location.replace(to.href);
    }
  },
};
