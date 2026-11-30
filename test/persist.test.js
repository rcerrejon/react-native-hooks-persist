const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { act, create } = require('react-test-renderer');
const { createStatePersist } = require('../createStatePersist');

function fixture() {
  const rows = new Map();
  const reads = [];
  const storage = {
    async getItem(db) {
      reads.push(db);
      return rows.has(db) ? rows.get(db) : null;
    },
    async setItem(db, raw) { rows.set(db, raw); },
    async removeItem(db) { rows.delete(db); },
  };
  return { rows, reads, storage, api: createStatePersist(storage) };
}

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test('orders reads, patches, removals and clears independently per database', async () => {
  const { api, rows, storage } = fixture();
  const gate = deferred();
  const originalWrite = storage.setItem;
  storage.setItem = async (db, raw) => {
    if (db === 'slow') await gate.promise;
    await originalWrite(db, raw);
  };
  const patch = { nested: { enabled: true }, discard: 1 };
  const first = api.setStatePersist('slow', patch);
  patch.nested.enabled = false;
  const burst = Array.from({ length: 40 }, (_, i) => api.setStatePersist('slow', String(i), i));
  const removal = api.removeStatePersist('slow', 'discard');
  const read = api.getStatePersist('slow');
  const clear = api.clearStatePersist('slow');
  await api.setStatePersist('fast', 'other', false);
  assert.equal(rows.has('slow'), false);
  gate.resolve();
  await Promise.all([first, ...burst, removal]);
  const record = await read;
  assert.equal(Object.keys(record).length, 41);
  assert.deepEqual(record.nested, { enabled: true });
  assert.equal(record['39'], 39);
  await clear;
  assert.equal(await api.getStatePersist('slow'), null);
  assert.deepEqual(await api.getStatePersist('fast'), { other: false });
});

test('preserves unreadable records and releases the queue after a failed write', async () => {
  const { api, rows, storage } = fixture();
  for (const raw of ['broken', 'null', '[]', '{"nested":{"constructor":1}}']) {
    rows.set('db', raw);
    await assert.rejects(api.setStatePersist('db', 'name', 'x'));
    await assert.rejects(api.removeStatePersist('db', 'name'));
    assert.equal(rows.get('db'), raw);
  }
  await api.clearStatePersist('db');
  const originalWrite = storage.setItem;
  storage.setItem = async () => { throw Error('disk full'); };
  await assert.rejects(api.setStatePersist('db', 'name', 'x'), /disk full/);
  storage.setItem = originalWrite;
  await api.setStatePersist('db', 'name', 'ok');
  assert.deepEqual(await api.getStatePersist('db'), { name: 'ok' });
});

test('rejects reserved fields and unsupported JSON inputs before modifying storage', async () => {
  const { api, rows } = fixture();
  await api.setStatePersist('db', { enabled: false, count: 0, note: null });
  const before = rows.get('db');
  for (const value of [undefined, NaN, Infinity, () => {}, { prototype: true }]) {
    await assert.rejects(api.setStatePersist('db', 'value', value));
  }
  await assert.rejects(api.setStatePersist('db', '__proto__', 1));
  await assert.rejects(api.setStatePersist('db', ['value']));
  await assert.rejects(api.removeStatePersist('db', ''));
  await assert.rejects(api.clearStatePersist(''));
  assert.equal(rows.get('db'), before);
});

test('debugging emits only a field count in development and skips production reads', async t => {
  const { api, reads, rows } = fixture();
  rows.set('db', '{"privateName":"privateValue"}');
  const log = t.mock.method(console, 'log', () => {});
  const previous = Object.getOwnPropertyDescriptor(global, '__DEV__');
  t.after(() => {
    if (previous) Object.defineProperty(global, '__DEV__', previous);
    else delete global.__DEV__;
  });
  global.__DEV__ = false;
  await api.debugStatePersist('db');
  assert.equal(reads.length, 0);
  global.__DEV__ = true;
  await api.debugStatePersist('db');
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [['Persisted field count:', 1]]);
});

test('hooks hydrate once, observe committed changes, and ignore unrelated databases', async () => {
  const { api, reads, rows, storage } = fixture();
  rows.set('db', '{"legacy":true}');
  const states = {};
  function Consumer({ id }) {
    states[id] = api.useStatePersist('db', 'default', { enabled: false });
    return null;
  }
  const tree = () => ['a', 'b'].map(id => React.createElement(Consumer, { key: id, id }));
  let root;
  await act(async () => { root = create(tree()); });
  assert.deepEqual(states.a[0], { legacy: true });
  assert.deepEqual(states.b[2], { ready: true, error: null });
  const count = reads.length;
  await act(async () => { root.update(tree()); });
  assert.equal(reads.length, count);
  const set = states.a[1];
  await act(async () => { await set('db', 'color', 'red'); });
  assert.deepEqual(states.b[0], { legacy: true, color: 'red' });
  assert.equal(states.a[1], set);
  await act(async () => { await set('other', 'color', 'blue'); });
  assert.equal(states.a[0].color, 'red');
  const originalWrite = storage.setItem;
  storage.setItem = async () => { throw Error('failed'); };
  await act(async () => { await assert.rejects(set('db', 'color', 'green')); });
  assert.equal(states.b[0].color, 'red');
  storage.setItem = originalWrite;
  await act(async () => { await api.removeStatePersist('db', 'color'); });
  assert.deepEqual(states.a[0], { legacy: true });
  await act(async () => { await api.clearStatePersist('db'); });
  assert.deepEqual(states.b[0], {});
  assert.equal(rows.has('db'), false);
  act(() => root.unmount());
});

test('switching databases or unmounting during hydration discards stale reads', async () => {
  const { api, storage, rows } = fixture();
  const gate = deferred();
  const started = deferred();
  storage.getItem = async db => {
    if (db === 'old' || db === 'unmounted') {
      started.resolve();
      await gate.promise;
    }
    return rows.get(db) || null;
  };
  let state;
  function Consumer({ db }) {
    state = api.useStatePersist(db, 'initial', db);
    return null;
  }
  let root;
  await act(async () => {
    root = create(React.createElement(Consumer, { db: 'old' }));
    await started.promise;
  });
  assert.equal(state[2].ready, false);
  await act(async () => { root.update(React.createElement(Consumer, { db: 'new' })); });
  assert.deepEqual(state[0], { initial: 'new' });
  assert.equal(state[2].ready, true);
  await act(async () => { root.update(React.createElement(Consumer, { db: 'unmounted' })); });
  act(() => root.unmount());
  gate.resolve();
  assert.equal(await api.getStatePersist('old'), null);
  assert.equal(await api.getStatePersist('unmounted'), null);
  assert.deepEqual(await api.getStatePersist('new'), { initial: 'new' });
});

test('hydration exposes a recoverable error without disclosing malformed data', async () => {
  const { api, rows } = fixture();
  rows.set('db', 'sensitive malformed content');
  let state;
  function Consumer() {
    state = api.useStatePersist('db', 'fallback', 1);
    return null;
  }
  let root;
  await act(async () => { root = create(React.createElement(Consumer)); });
  assert.deepEqual(state[0], { fallback: 1 });
  assert.equal(state[2].ready, false);
  assert.equal(state[2].error.message, 'Stored state contains invalid JSON.');
  await act(async () => { await api.clearStatePersist('db'); });
  assert.deepEqual(state[2], { ready: true, error: null });
  act(() => root.unmount());
});
