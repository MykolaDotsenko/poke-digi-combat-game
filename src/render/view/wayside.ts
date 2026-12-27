import { View } from '.';
import type { Quest, QuestEvent } from '../../quest';
import { TINDER, blowing } from '../../quest/sky';
import type { Country } from '../quest';
import type { Weather } from '../quest/climate';
import { MM } from '../units';
import { CALLS, beat } from './calls';
import { DUSKY, GOLD, LEAVES, SEA, WET } from './tints';

/** What happens beside the way: every deed of the adventure as light, dust and small life. */
export abstract class Wayside extends View {
  protected country?: Country;
  protected quest?: Quest;
  /** height of the ground under him, thousandths */ protected floor = 0;

  protected sight(e: QuestEvent) {
    const { fx, country } = this,
      down = this.floor * MM;
    if (!('x' in e)) {
      if (e.type === 'fallen') this.punch = 0.8;
      if (e.type === 'back') this.leap();
      if (e.type === 'noon' && e.what === 'burn') this.punch = Math.max(this.punch, 0.5);
      return;
    }
    const x = e.x * MM,
      y = e.y * MM - down;
    switch (e.type) {
      case 'grain':
        fx.fleck({ x, y }, 7, '#ffd060', 1.8, 2, 0.035);
        break;
      case 'feather':
        fx.shock(x, y, '#ffd98a', 2.6, 0.6);
        fx.fleck({ x, y }, 26, '#ffe9a8', 3.2, 1.5, 0.05);
        fx.down(x, y, 8, 2);
        break;
      case 'baba':
        fx.shock(x, y + 0.05, '#ffb347', 3.2, 0.8, true);
        fx.fleck({ x, y: y + 1.4 }, 18, '#ffc45a', 1.6, -1, 0.04);
        break;
      case 'bounce':
        country?.spring(e.x);
        fx.shock(x, y + 0.1, '#ffc45a', 1.9, 0.4, true);
        fx.fleck({ x, y: y + 0.2 }, 14, '#ffd98a', 2.6, 1, 0.04);
        break;
      case 'tread':
        fx.powder(x, y - 0.1, 0, 5, 0.6, '#8a8468', true);
        fx.shed(x, y + 3.4, 3, 1.6, this.tints);
        this.shake = Math.max(this.shake, 0.035);
        break;
      case 'astray':
        // the wood has turned about him: the picture goes back with him, behind a curtain of leaves
        this.look.x -= e.by * MM;
        this.pos.x -= e.by * MM;
        fx.shed(x, y + 2.4, 46, 5, this.tints);
        fx.leaves(x, y + 1, 26, 4.5);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'leshy':
        this.master(e.what, x, y, e.n);
        break;
      case 'serpent':
        this.worm(e.what, x, y);
        break;
      case 'shadow':
        this.shade(e.what, x, y);
        break;
      case 'flock':
        if (e.what === 'there') break;
        fx.shock(x, y, '#ffe9b0', e.what === 'come' ? 3.4 : 2.2, 0.7);
        fx.down(x, y, e.what === 'come' ? 10 : 18, 2.4);
        break;
      case 'puff':
        fx.powder(x, y, 0, 16, 1.2, '#f4f8ff');
        fx.wisp({ x, y }, 6, '#e8f0ff', 0, 0.5, 0.4);
        break;
      case 'heap':
        this.gold(x, y, 26);
        break;
      case 'warm':
      case 'kindled':
        country?.kindle(TINDER);
        fx.shock(x, y, '#ffb84a', e.type === 'warm' ? 3 : 7, e.type === 'warm' ? 0.6 : 1.1);
        fx.embers(x, y, e.type === 'warm' ? 26 : 60, 2);
        this.punch = Math.max(this.punch, e.type === 'warm' ? 0.25 : 0.7);
        if (e.type === 'kindled') this.shake = Math.max(this.shake, 0.14);
        break;
      case 'tinder':
        country?.kindle(e.n);
        fx.sparks(x, y, 16, 4);
        fx.embers(x, y, 14, 1);
        break;
      case 'snuffed':
        fx.shock(x, y, '#5a7aff', 9, 1.2);
        fx.wisp({ x, y }, 22, '#3a3a5a', 0, 1.6, 0.6);
        this.shake = Math.max(this.shake, 0.2);
        break;
      case 'stuck':
        fx.powder(x, y, 0, 5, 0.5, '#8a8494');
        fx.fleck({ x, y: y + 0.1 }, 6, '#ff8a3a', 1.6, 3, 0.03);
        break;
      case 'vyr':
        this.wave(e.what, x, y);
        break;
      case 'tide':
        fx.shock(x, y + 0.4, '#8ff0ff', e.what === 'in' ? 9 : 5, 1.4, true);
        if (e.what === 'in') this.splash(x + (Math.random() - 0.5) * 6, y + 0.4, 14, 3);
        break;
      case 'beat':
        // somebody below has answered: one feels it before one hears it
        fx.shock(x, 0.12, '#bff8ff', 7 + e.n * 3, 0.9, true);
        fx.powder(x, 0.1, 0, 8, 1, '#cfeee8', true);
        this.shake = Math.max(this.shake, 0.16 + e.n * 0.04);
        this.punch = Math.max(this.punch, 0.2);
        break;
      case 'foam':
        this.splash(x, y + 0.1, 5, 1.6);
        break;
      case 'geyser':
        this.splash(x, y + 0.4, 22, 5);
        fx.wisp({ x, y: y + 1 }, 6, '#dff8ff', 0, 2.4, 0.6);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'plunge':
        this.splash(x, y + 0.1, 14, 3.4);
        break;
      case 'stranded':
        fx.dust(x, 8, 1.2);
        fx.feathers(x, y + 0.5, 6, 1.6);
        this.shake = Math.max(this.shake, 0.06);
        break;
      case 'cloak':
        this.nobody(e.what, x, y);
        break;
      case 'lit':
        country?.ring(e.n, true);
        fx.shock(x, y, '#ffc45a', 3.4, 0.7);
        fx.fleck({ x, y }, 26, '#ffd98a', 3, 1, 0.045);
        this.punch = Math.max(this.punch, 0.25);
        break;
      case 'smoke':
        // the blow has gone through it
        fx.wisp({ x, y }, 6, '#3a2c66', 0.3, 0.5, 0.3);
        fx.fleck({ x, y }, 5, '#8a6aff', 1.6, -1, 0.03);
        break;
      case 'dim':
        fx.shock(x, y, '#ffb84a', 1.6, 0.35);
        fx.wisp({ x, y }, 5, '#8d8798', 0, 0.6, 0.2);
        break;
      case 'draft':
        fx.fleck({ x, y: y + 0.3 }, 14, '#9af4ff', 1.4, -4, 0.035);
        break;
      case 'seethe':
        fx.embers(x, Math.max(y - 6, -3), 8, 0.8);
        break;
      case 'spout':
        fx.embers(x, 1.5, 14, 0.9);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'splash':
        fx.crumble(x, y, 0, 8);
        fx.embers(x, y, 12, 0.7);
        break;
      case 'sear':
        fx.embers(x, 0.1, 5, 0.6);
        fx.wisp({ x, y: 0.1 }, 2, '#d8b8a8', 0, 1.2, 0.2);
        break;
      case 'chase':
        if (this.quest?.level.dusk) fx.wisp({ x, y: 1 }, 24, '#2a1c54', 1, 1.4, 0.6);
        else if (e.what !== 'over') fx.embers(x, 1, 30, 2);
        this.shake = Math.max(this.shake, e.what === 'start' ? 0.3 : 0.16);
        this.punch = Math.max(this.punch, e.what === 'over' ? 0.2 : 0.5);
        break;
      case 'crumble':
        fx.crumble(x, y, 0, 14);
        fx.powder(x, y - 0.2, 0, 10, 0.8, '#a89a8c', true);
        break;
      case 'spark':
        fx.fleck({ x, y: y + 0.2 }, 10, '#7affe8', 2.4, 5, 0.03);
        break;
      case 'sweat':
        fx.wisp({ x, y }, 5, '#ffb060', 0.2, 1.5, 0.12);
        fx.fleck({ x, y }, 4, '#ffcf70', 1.2, -2, 0.03);
        break;
      case 'lost':
        fx.fleck({ x, y: Math.max(y, -3) }, 12, '#ffd060', 3, 4, 0.04);
        break;
      case 'burst':
        fx.fleck({ x, y }, 30, '#ffd070', 3, 0, 0.05);
        fx.wisp({ x, y }, 10, '#ffd9a0', 0, 1, 0.3);
        break;
      case 'howl':
        fx.shock(x, 1.6, CALLS[this.quest!.hero].ring, 9, 1.1);
        break;
      case 'hail':
        CALLS[this.quest!.hero].out?.(fx, x, y, this.quest!.w.f[0].facing);
        break;
      case 'stair':
        (CALLS[this.quest!.hero].stair ?? beat)(fx, x, y, this.quest!.look);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'glide':
        fx.wisp({ x: x - this.quest!.look * 0.7, y: y + 0.5 }, 1, '#dfe8d8', -this.quest!.look * 0.6, 0.2, 0.09);
        break;
      case 'moss':
        fx.leaves(x, y + 0.2, 1, 0.5);
        fx.fleck({ x, y: y + 0.3 }, 3, '#b6ee5c', 0.7, -0.6, 0.026);
        break;
      case 'answer':
        country?.ring(e.n, false);
        fx.shock(x, y + 1.9, ['#8fd0ff', '#ffc45a', '#c79aff'][e.n % 3], 2.6, 0.8);
        break;
      case 'right':
        country?.ring(e.n, true);
        fx.shock(x, y + 1.6, '#ffe9b0', 2.4, 0.5);
        fx.fleck({ x, y: y + 1.6 }, 16, '#ffd98a', 3, 1, 0.045);
        break;
      case 'wrong':
        country?.ring(e.n, true);
        fx.powder(x, y + 1.2, 0, 8, 1, '#8d8a92');
        this.shake = Math.max(this.shake, 0.06);
        break;
      case 'warn':
        fx.shock(
          x,
          y + 0.6,
          e.kind === 'magpie' || e.kind === 'wisp' || e.kind === 'weaver' || DUSKY.has(e.kind) || WET.has(e.kind) ? '#8fdcff' : '#ffb347',
          1.3,
          0.32,
        );
        break;
      case 'deed':
        if (e.kind === 'serpent') {
          fx.debris(x, 10);
          fx.embers(x, 0.2, 22, 2);
          this.shake = Math.max(this.shake, 0.26);
        } else if (e.kind === 'warden') {
          fx.embers(x + e.dir * 2, 0.2, 14, 0.8);
          this.shake = Math.max(this.shake, 0.1);
        } else if (e.kind === 'shadow') {
          fx.dust(x, 20, 2.8);
          fx.shock(x, 0.15, '#8a6aff', 4.2, 0.5, true);
          this.shake = Math.max(this.shake, 0.3);
        } else if (e.kind === 'cloak') {
          fx.dust(x, 18, 2.6);
          fx.shock(x, 0.15, '#7a9aff', 4, 0.5, true);
          this.shake = Math.max(this.shake, 0.26);
        } else if (e.kind === 'vyr') {
          this.splash(x, 0.4, 30, 4.6);
          fx.shock(x, 0.15, '#8ff0ff', 4.4, 0.5, true);
          this.shake = Math.max(this.shake, 0.24);
        } else if (e.kind === 'crab') fx.dust(x - e.dir * 0.5, 7, 1.2);
        else if (e.kind === 'eel' || e.kind === 'wrack') this.splash(x, y, 9, 2.6);
        else if (e.kind === 'jelly') fx.shock(x, y, '#ff9af0', 2.4, 0.4);
        else if (e.kind === 'sere') this.gold(x, y, 14);
        else if (e.kind === 'hoop') fx.dust(x - e.dir * 0.5, 7, 1.2);
        else if (e.kind === 'hand') {
          fx.debris(x, 8);
          fx.dust(x, 9, 1.3);
          this.shake = Math.max(this.shake, 0.1);
        } else if (e.kind === 'mare') fx.dust(x - e.dir * 0.6, 7, 1.2);
        else if (e.kind === 'umbra') fx.wisp({ x, y }, 5, '#2a1c54', 0.4, 0.2, 0.3);
        else if (e.kind === 'mound') {
          fx.debris(x + e.dir * 0.9, 12);
          fx.dust(x + e.dir * 0.9, 12, 1.6);
          this.shake = Math.max(this.shake, 0.2);
        } else if (e.kind === 'leshy') {
          fx.dust(x, 18, 2.4);
          fx.leaves(x, 1, 18, 4);
          this.shake = Math.max(this.shake, 0.26);
        } else if (e.kind === 'stump' || e.kind === 'boar') {
          fx.dust(x - e.dir * 0.7, 9, 1.3);
          fx.leaves(x, y, 6, 2);
        } else if (e.kind === 'straw') fx.wisp({ x, y: y - 0.8 }, 3, '#b8aa8c', 0, 0.3, 0.12);
        break;
      case 'clank':
        fx.block(x + e.dir * -0.7, y);
        break;
      case 'hurt':
        country?.struck(e.id);
        this.chaff(e.kind, x, y, e.dir, e.heavy ? 14 : 6);
        break;
      case 'fell':
        country?.struck(e.id);
        this.chaff(e.kind, x, y, e.dir, 30);
        if (e.kind === 'cinder') {
          fx.shock(x, y, '#ff8a2c', 3.4, 0.45);
          fx.embers(x, y, 40, 1.6);
          this.shake = Math.max(this.shake, 0.18);
        }
        fx.shock(x, y, '#ffcf80', 2.2, 0.4);
        this.punch = Math.max(this.punch, 0.35);
        break;
      case 'lady':
        fx.shock(x, y, '#ffd070', e.what === 'kneel' ? 7 : 3.6, e.what === 'kneel' ? 1.6 : 0.6);
        fx.fleck({ x, y }, 24, '#ffdc80', 4, 0, 0.05);
        if (e.what === 'kneel') this.punch = 1;
        break;
    }
  }
  /** What the master of the forest does to it. */
  private master(what: Extract<QuestEvent, { type: 'leshy' }>['what'], x: number, y: number, n: number) {
    const { fx } = this,
      low = y - 1.5;
    if (what === 'wrong') {
      this.country?.ring(n, true);
      fx.leaves(x, y, 22, 3);
      fx.powder(x, y, 0, 8, 0.9, '#8a9468');
      this.shake = Math.max(this.shake, 0.08);
      return;
    }
    fx.leaves(x, low + 1, what === 'found' ? 40 : 30, 5);
    fx.shed(x, low + 5, 26, 4, this.tints);
    if (what === 'small') return;
    fx.shock(x, low + 1, what === 'found' ? '#ffd45a' : '#8affb0', what === 'kneel' ? 7 : 4, what === 'kneel' ? 1.6 : 0.7);
    if (what !== 'found') fx.dust(x, 16, 2.4);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : 0.5);
    if (what === 'rise' || what === 'tall') this.shake = Math.max(this.shake, 0.3);
  }
  /** What the one under the bridge does to it. */
  private worm(what: Extract<QuestEvent, { type: 'serpent' }>['what'], x: number, y: number) {
    const { fx } = this;
    if (what === 'inhale') return void fx.shock(x, y, '#ffd8a0', 3, 0.9);
    fx.shock(x, y, what === 'kneel' ? '#ffe2a0' : '#ff8a3c', what === 'kneel' ? 7 : 4, what === 'kneel' ? 1.6 : 0.6);
    fx.embers(x, y, what === 'choke' ? 14 : 34, 1.6);
    if (what === 'choke') fx.wisp({ x, y }, 8, '#4a4048', 0, 1.4, 0.4);
    this.shake = Math.max(this.shake, what === 'rise' || what === 'head' ? 0.32 : what === 'blaze' ? 0.24 : 0.1);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : what === 'choke' ? 0.2 : 0.5);
  }
  /** What the shadow of the thief does to it. */
  private shade(what: Extract<QuestEvent, { type: 'shadow' }>['what'], x: number, y: number) {
    const { fx } = this;
    if (what === 'answer') {
      // his voice comes back to him, from seven sides
      this.country?.reply();
      for (const [k, far] of [0, 5, -6, 9].entries()) fx.shock(x + far, y + 1 + k * 0.3, '#9db8ff', 6 + k * 2, 0.9 + k * 0.2);
      this.punch = Math.max(this.punch, 0.4);
      return;
    }
    if (what === 'gather') return void fx.shock(x, y, '#8a6aff', 5, 0.9);
    const light = what === 'choke' || what === 'kneel';
    fx.shock(x, y, light ? '#bfe8ff' : '#7a5aff', what === 'kneel' ? 8 : 4.6, what === 'kneel' ? 1.8 : 0.7);
    fx.wisp({ x, y }, light ? 14 : 22, '#2a1c54', 0, 1.2, 0.6);
    fx.fleck({ x, y }, 30, light ? '#d8f4ff' : '#9a7aff', 4, -1, 0.05);
    this.shake = Math.max(this.shake, what === 'rise' || what === 'grow' ? 0.32 : what === 'flood' ? 0.26 : 0.12);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : 0.5);
  }
  /** What the one without a place does to it. */
  private nobody(what: Extract<QuestEvent, { type: 'cloak' }>['what'], x: number, y: number) {
    const { fx } = this;
    if (what === 'lean') return void fx.shock(x, y, '#7a9aff', 3, 0.8);
    if (what === 'breath') return void fx.shock(x, y + 1, '#7a9aff', 6, 1.2);
    const light = what === 'choke' || what === 'birds' || what === 'kneel';
    fx.shock(x, y, light ? '#ffe0a0' : '#7a9aff', what === 'kneel' ? 9 : 4.4, what === 'kneel' ? 1.9 : 0.7);
    fx.wisp({ x, y }, light ? 8 : 18, '#1a2048', 0, 0.9, 0.55);
    fx.fleck({ x, y }, 28, light ? '#ffe9b8' : '#a8c4ff', 3.6, -0.5, 0.05);
    if (what === 'birds') fx.down(x, y + 1.4, 26, 4);
    this.shake = Math.max(this.shake, what === 'grow' || what === 'rise' ? 0.3 : what === 'blow' ? 0.26 : 0.08);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : what === 'veil' ? 0.2 : 0.45);
  }
  /** What the first wave does to it. */
  private wave(what: Extract<QuestEvent, { type: 'vyr' }>['what'], x: number, y: number) {
    const { fx } = this;
    if (what === 'whirl' || what === 'gather') return void fx.shock(x, y, '#7ae8f0', what === 'whirl' ? 4 : 6, 1.1);
    const light = what === 'choke' || what === 'kneel';
    fx.shock(x, y, light ? '#ffe9b8' : '#7ae8f0', what === 'kneel' ? 9 : 5, what === 'kneel' ? 1.9 : 0.7);
    this.splash(x, y - 0.6, light ? 26 : 44, what === 'burst' ? 6.5 : 4.4);
    fx.wisp({ x, y }, 12, '#d8f8ff', 0, 1.2, 0.6);
    this.shake = Math.max(this.shake, light ? 0.12 : 0.32);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : 0.45);
  }
  /** Drops, and a little foam. */
  private splash(x: number, y: number, n: number, speed: number) {
    this.fx.fleck({ x, y }, n, '#c8f6ff', speed, 7, 0.045);
    this.fx.fleck({ x, y }, Math.ceil(n * 0.5), '#5ad0dc', speed * 0.8, 6, 0.06);
    this.fx.wisp({ x, y }, Math.ceil(n * 0.16), '#e8fbff', 0, 0.6, 0.3);
  }
  /** A handful of last year's leaves. */
  private gold(x: number, y: number, n: number) {
    this.fx.leaves(x, y, Math.ceil(n * 0.6), 3.4);
    this.fx.shed(x, y + 0.6, n, 1.4, GOLD.second);
  }
  /** The leaves of this place, by its light. */
  private get tints() {
    const w = this.country!.clime.at(this.look.x);
    const place = this.quest?.level.place,
      all = place === 'vyrii' ? GOLD : place === 'lukomore' ? SEA : LEAVES;
    return all[(Object.keys(w) as (keyof typeof w)[]).reduce((a, b) => (w[b] > w[a] ? b : a))];
  }
  /** What everybody is stuffed with. */
  private chaff(kind: string, x: number, y: number, dir: number, n: number) {
    const { fx } = this;
    if (kind === 'umbra' || kind === 'shadow') {
      fx.wisp({ x, y }, Math.ceil(n * 0.5), '#2a1c54', dir * 0.8, 0.6, 0.35);
      fx.fleck({ x, y }, n, '#9ae8ff', 3.4, 1, 0.045);
    } else if (kind === 'mare') fx.fleck({ x, y }, n, '#b8f4ff', 3.4, 2, 0.05);
    else if (WET.has(kind)) this.splash(x, y, n, 3.6);
    else if (kind === 'crab') fx.crumble(x, y, 0, n);
    else if (kind === 'diver') fx.feathers(x, y, n, 2.2);
    else if (kind === 'sere') this.gold(x, y, n);
    else if (kind === 'hoop') fx.fleck({ x, y }, n, '#7ad8a0', 3.2, 3, 0.05);
    else if (kind === 'raven') {
      fx.wisp({ x, y }, Math.ceil(n * 0.6), '#4a4654', dir * 0.4, 0.3, 0.2);
      fx.embers(x, y, Math.ceil(n * 0.5), 0.5);
    } else if (kind === 'doused') fx.sparks(x, y, n, 3.4, dir);
    else if (kind === 'cloak') {
      fx.wisp({ x, y }, Math.ceil(n * 0.4), '#1a2048', dir * 0.6, 0.5, 0.35);
      fx.fleck({ x, y }, n, '#c8d8ff', 3.4, 1, 0.045);
    } else if (kind === 'moth') fx.wisp({ x, y }, Math.ceil(n * 0.7), '#b8b0c0', dir * 0.4, 0.3, 0.16);
    else if (kind === 'hand') fx.crumble(x, y, 0, n);
    else if (kind === 'mound') fx.crumble(x, y, 0, n);
    else if (kind === 'cinder' || kind === 'kite' || kind === 'serpent') fx.embers(x, y, n, 0.7);
    else if (kind === 'warden') fx.sparks(x, y, n, 4, dir);
    else if (kind === 'toad') fx.fleck({ x, y }, n, '#5c4a6a', 3, 5, 0.06);
    else if (kind === 'magpie') fx.feathers(x, y, n, 2.2);
    else if (kind === 'boar' || kind === 'stump' || kind === 'leshy') {
      fx.crumble(x, y, 0, Math.ceil(n * 0.7));
      fx.leaves(x, y, Math.ceil(n * 0.6), 2.6);
    } else if (kind === 'wisp' || kind === 'weaver') fx.fleck({ x, y }, n, '#8affe0', 3.2, 3, 0.04);
    else if (kind === 'lady') fx.fleck({ x, y }, n, '#ffd070', 3.4, 2, 0.045);
    else fx.straw(x, y, n, dir);
  }
  /** Small life in the air of each kind of weather. */
  protected breeze(q: Quest) {
    const { fx } = this,
      w = this.country!.clime.at(this.look.x),
      x = this.look.x + (Math.random() - 0.3) * 22;
    if (q.level.place === 'forest') {
      if (Math.random() < 0.55) fx.shed(x, 7, 1, 1, this.tints);
      if (Math.random() < w.second + w.third + w.last * 0.5) fx.firefly(x);
      if (Math.random() < 0.12) fx.wisp({ x, y: 0.4, z: -3 - Math.random() * 5 }, 1, w.first > 0.5 ? '#ffd0a0' : '#a8e8d8', 0.3, 0.15, 0.5);
      return;
    }
    if (q.level.place === 'nava') return this.souls(q, x, w.last);
    if (q.level.place === 'vyrii') return this.heights(q, x, w);
    if (q.level.place === 'lukomore') return this.brine(q, x, w);
    if (q.level.place === 'bridge') {
      const hot = 1 - w.last;
      if (Math.random() < hot) fx.embers(x, -1 + Math.random() * 3, 1, 2);
      if (Math.random() < hot * 0.8) fx.ember(x);
      if (Math.random() < w.first * 0.5) fx.wisp({ x, y: 0.3, z: -2 - Math.random() * 6 }, 1, '#5a4a50', 0.3, 0.9, 0.4);
      if (q.chase && Math.random() < 0.9) fx.embers(q.chase.x * MM, 1 + Math.random() * 2, 3, 1.4);
      if (Math.random() < w.last) fx.blades(x, 2, 0.7, -2 - Math.random() * 4, ['#ffffff', '#fff2f6', '#ffe0ea']);
      return;
    }
    if (Math.random() < w.first) fx.flake(x, 6 + Math.random() * 3);
    if (Math.random() < w.third * 0.7) fx.wisp({ x, y: 0.2, z: -2 - Math.random() * 6 }, 1, '#ffdf9a', 0.2, 0.9, 0.12);
    if (w.second > 0.4 && q.w.tick % 45 === 0) fx.fleck({ x, y: 4 + Math.random() * 3, z: -9 }, 5, '#8affe8', 1.2, 5, 0.03);
    if (w.last > 0.4) {
      fx.blades(x, 1, 0.6, -2 - Math.random() * 4, ['#ffffff', '#ffd9e6', '#ff6a5a', '#8fb4ff']);
      if (Math.random() < 0.3) fx.firefly(x);
    }
  }
  /** Salt in the air: spray over the edge, petals of the pear trees, rain from the side where the Fish is. */
  private brine(q: Quest, x: number, w: Weather) {
    const { fx } = this;
    if (Math.random() < w.first * 0.25) fx.wisp({ x, y: 0.2, z: -2 - Math.random() * 6 }, 1, '#f4e8cc', 0.5, 0.1, 0.4);
    if (Math.random() < w.second * 0.45) fx.blades(x, 3, 0.6, -2 - Math.random() * 4, ['#ffffff', '#ffe4ea', '#ffd0dc']);
    if (Math.random() < w.second * 0.3 + w.last * 0.3) fx.firefly(x);
    if (Math.random() < w.third * 0.8) fx.wisp({ x, y: 0.3 + Math.random(), z: -1.5 - Math.random() * 6 }, 1, '#c8e4e4', -1.2, 0.2, 0.4);
    if (Math.random() < w.third * 0.7) fx.fleck({ x, y: 5, z: -1 - Math.random() * 3 }, 2, '#c8f0f4', 1.4, 9, 0.02);
    if (w.last > 0.4) fx.blades(x, 2, 0.6, -2 - Math.random() * 4, ['#ffffff', '#fff0d8', '#d8f0ff']);
    if (q.chase) {
      const at = q.chase.x * MM;
      fx.fleck({ x: at + 0.6, y: 0.4 + Math.random() * 3 }, 4, '#e4fbff', 3.4, 6, 0.05);
      if (Math.random() < 0.4) fx.wisp({ x: at + 1, y: 0.3 }, 1, '#e8fbff', 1.4, 0.8, 0.45);
    }
    const from = this.country?.maw,
      e = q.foes.find((o) => o.kind === 'vyr');
    if (from && e?.state === 'inhale') for (let i = 0; i < 4; i++) fx.drawn(from.x, from.y - this.floor * MM, 9);
    if (from && e?.state === 'sweep') this.splash(from.x + e.face, 0.3, 4, 3);
  }
  /** Leaves and down that go with the wind; at the top a little snow; round the great fire its sparks. */
  private heights(q: Quest, x: number, w: Weather) {
    const { fx } = this,
      gale = q.level.winds?.find((o) => x > o.x * MM - 6 && x < (o.x + o.w) * MM + 6),
      by = gale ? blowing(q, gale) : 0,
      seat = this.country!.end === 'seat';
    if (Math.random() < 0.3 + w.second * 0.6) fx.shed(x, 7, 1, 1, this.tints);
    if (by) for (let i = 0; i < 2; i++) fx.blades(x - Math.sign(by) * 6, 1, Math.sign(by) * 1.5, -1 - Math.random() * 3, this.tints);
    if (Math.random() < w.first * 0.4) fx.wisp({ x, y: -0.6, z: -2 - Math.random() * 6 }, 1, '#f0f6ff', 0.3, 0.12, 0.6);
    if (Math.random() < w.second * 0.35) fx.firefly(x);
    if (Math.random() < w.third * 0.5) fx.flake(x, 6 + Math.random() * 3);
    if (q.hearth?.lit && Math.abs(q.hearth.x * MM - this.look.x) < 16) fx.embers(q.hearth.x * MM, 1.4, 1, 0.8);
    if (w.last > 0.4) {
      if (seat) {
        fx.firefly(x);
        // what he has kept under the cloak all this time goes back where it belongs
        const who = q.foes.find((o) => o.kind === 'cloak');
        if (who && this.country!.freed < 14)
          fx.fleck({ x: who.x * MM, y: 1.2 + Math.random(), z: 0.3 }, 1, Math.random() < 0.5 ? '#fff0c0' : '#c8dcff', 0.7, -2.2, 0.07);
      } else fx.blades(x, 2, 0.6, -2 - Math.random() * 4, ['#ffffff', '#e4f4ff', '#fff6d8']);
    }
    const from = this.country?.maw,
      e = q.foes.find((o) => o.kind === 'cloak');
    if (from && e?.state === 'inhale') for (let i = 0; i < 5; i++) fx.drawn(from.x, from.y - this.floor * MM, 10);
  }
  /** Lights that nobody has lit: they rise slowly, and in the last field all of them go one way. */
  private souls(q: Quest, x: number, last: number) {
    const { fx } = this;
    if (Math.random() < 0.7) fx.soul(x, last > 0.4 ? '#ffd98a' : Math.random() < 0.3 ? '#b69aff' : '#9af4ff');
    if (Math.random() < 0.16 * (1 - last)) fx.wisp({ x, y: 0.3, z: -3 - Math.random() * 5 }, 1, '#5a7a9a', 0.2, 0.15, 0.5);
    if (last > 0.3 && Math.random() < 0.5) fx.firefly(x);
    const from = this.country?.maw,
      e = q.foes.find((o) => o.kind === 'shadow');
    if (from && e?.state === 'inhale') for (let i = 0; i < 5; i++) fx.drawn(from.x, from.y - this.floor * MM, 9);
    if (q.chase) fx.wisp({ x: q.chase.x * MM, y: Math.random() * 3 }, 2, '#2a1c54', 1.4, 0.3, 0.5);
  }
}
