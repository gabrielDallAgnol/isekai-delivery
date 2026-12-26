/**
 * How fast the valley is made. Behind a loading screen it is made in one go. Behind the garage it is made a few
 * milliseconds at a time, after each picture of the garage has been drawn, so that whoever is painting the car there
 * never feels it.
 *
 * WHOEVER MAKES SOMETHING asks between two pieces of work, and as often as it likes, since asking costs next to nothing:
 *
 *   if (pace.due) await pace.rest();
 *
 * The page's side is `give`: once a frame, after the picture is drawn, so many milliseconds. A page that never gives any
 * and has not said `limited` is never made to wait: nothing is ever due.
 *
 * No piece of work between two questions should be longer than about PIECE: a piece cannot be stopped once it is begun.
 */
export const PIECE = 4;

export class Pace {
  /** Somebody stands at the shut door and waits for what is made, and nothing moves there any more: what he will not see at once may come after what he will. */
  wanted = false;
  /** Something has been drawn on the page's own picture in this frame: it has to be drawn over. */
  drawnOn = false;
  /** False: everything at once. */
  limited: boolean;
  private until = 0;
  private waiting: Array<() => void> = [];
  /** When the piece of work now being done was begun, and for whom; for measuring (`&pace` on the valley's page). */
  private began = 0;
  /** The longest pieces of work there were, milliseconds, by who did them. */
  readonly longest: Record<string, number> = {};
  /** When each of them began, by the page's clock, ms. */
  readonly when: Record<string, number> = {};
  /** Who is at work: whoever begins to make something says so. */
  private working = '';
  get who(): string {
    return this.working;
  }
  set who(who: string) {
    this.when[(this.working = who)] ??= Math.round(performance.now());
  }

  constructor(limited = false) {
    this.limited = limited;
    this.began = performance.now();
  }
  /** The time given for this frame is used up. */
  get due(): boolean {
    this.mark();
    return this.limited && this.began >= this.until;
  }
  /** Until there is time again. */
  rest(): Promise<void> {
    this.mark();
    if (!this.limited) return Promise.resolve();
    return new Promise<void>((done) => this.waiting.push(done)).then(() => void (this.began = performance.now()));
  }
  /** So many milliseconds from now. Whoever waits goes on as soon as the page's own code is done. */
  give(spare: number): void {
    this.until = performance.now() + spare;
    const { waiting } = this;
    this.waiting = [];
    for (const go of waiting) go();
  }
  /** No more waiting for anybody. */
  hurry(): void {
    this.limited = false;
    this.give(Infinity);
  }
  /** Something else than work has gone by (a file came over the network): the piece begins here. */
  fresh(): void {
    this.began = performance.now();
  }
  private mark(): void {
    const now = performance.now();
    const took = now - this.began;
    if (took > (this.longest[this.who] ?? 0)) this.longest[this.who] = Math.round(took * 10) / 10;
    this.began = now;
  }
}
