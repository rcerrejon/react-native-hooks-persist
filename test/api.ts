import * as persist from '..';
import { createStatePersist, PersistStorage } from '../createStatePersist';

declare const storage: PersistStorage;
const custom = createStatePersist(storage);
const [values, set, status] = persist.useStatePersist('prefs', 'color', 'red');
const color: string = values.color;
const ready: boolean = status.ready;
const writes: Promise<void>[] = [
  set('prefs', 'color', color),
  custom.setStatePersist('prefs', { color, ready }),
  persist.removeStatePersist('prefs', 'color'),
  persist.clearStatePersist('prefs'),
  custom.debugStatePersist('prefs'),
];
const read: Promise<Record<string, boolean> | null> = persist.getStatePersist<boolean>('prefs');
// @ts-expect-error A single field update also needs a value.
persist.setStatePersist('prefs', 'color');
// @ts-expect-error A patch must be a field map.
persist.setStatePersist('prefs', ['blue']);
