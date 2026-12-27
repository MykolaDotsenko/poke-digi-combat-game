import { expect, it } from 'vitest';
import { script as meadows } from '../src/tale/quest/meadows';
import { script as forest } from '../src/tale/quest/forest';
import { script as bridge } from '../src/tale/quest/bridge';
import { script as nava } from '../src/tale/quest/nava';
import { script as vyrii } from '../src/tale/quest/vyrii';
import { script as lukomore } from '../src/tale/quest/lukomore';

/** A scene the country asks for and nobody has written stops the game. */
it.each([meadows, forest, bridge, nava, vyrii, lukomore])('$name: усе, що просить дорога, написано', (s) => {
  for (const t of s.level.triggers) {
    if (t.talk) expect(s.talks[t.talk], t.talk).toBeTruthy();
    if (t.aside) expect(s.asides[t.aside], t.aside).toBeTruthy();
  }
});
