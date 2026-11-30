const { useEffect, useMemo, useState } = require('react');

function checkName(name) {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('Storage and field names must be nonempty strings.');
  }
}

function checkKey(key) {
  if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
    throw new TypeError('Reserved property in persisted state.');
  }
}

function field(name, value) {
  checkName(name);
  checkKey(name);
  return { [name]: value };
}

function asRecord(record) {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    throw new TypeError('Persisted state must be a JSON object.');
  }
  return record;
}

function jsonValue(key, value) {
  checkKey(key);
  const type = typeof value;
  if (
    type === 'undefined' ||
    type === 'function' ||
    type === 'symbol' ||
    (type === 'number' && !Number.isFinite(value))
  ) {
    throw new TypeError('Persisted values must be JSON serializable.');
  }
  return value;
}

function parseRecord(raw) {
  try {
    return asRecord(JSON.parse(raw, jsonValue));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new TypeError('Stored state contains invalid JSON.');
    }
    throw error;
  }
}

// Capture a JSON snapshot before queuing a write so callers can reuse their input.
function snapshot(record) {
  const raw = JSON.stringify(asRecord(record), jsonValue);
  const copy = asRecord(JSON.parse(raw));
  Object.keys(copy).forEach(checkName);
  return copy;
}

function createStatePersist(storage) {
  const pending = new Map();
  const listeners = new Map();

  function enqueue(db, operation) {
    checkName(db);
    const previous = pending.get(db) || Promise.resolve();
    const result = previous.then(operation);
    // A failed operation must release the queue for the next caller.
    const release = () => {
      if (pending.get(db) === tail) pending.delete(db);
    };
    const tail = result.then(release, release);
    pending.set(db, tail);
    return result;
  }

  async function read(db) {
    const raw = await storage.getItem(db);
    return raw === null ? null : parseRecord(raw);
  }

  function publish(db, record) {
    const subscribers = listeners.get(db);
    if (subscribers) subscribers.forEach(notify => notify(record));
  }

  async function commit(db, record) {
    await storage.setItem(db, JSON.stringify(record));
    publish(db, record);
  }

  async function getStatePersist(db) {
    return enqueue(db, () => read(db));
  }

  async function setStatePersist(db, key, value) {
    const patch = snapshot(typeof key === 'string' ? field(key, value) : key);
    return enqueue(db, async () => {
      const record = await read(db);
      await commit(db, Object.assign(record || {}, patch));
    });
  }

  async function removeStatePersist(db, key) {
    checkName(key);
    checkKey(key);
    return enqueue(db, async () => {
      const record = await read(db);
      if (record && Object.prototype.hasOwnProperty.call(record, key)) {
        delete record[key];
        await commit(db, record);
      }
    });
  }

  async function clearStatePersist(db) {
    return enqueue(db, async () => {
      await storage.removeItem(db);
      publish(db, {});
    });
  }

  async function debugStatePersist(db) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      const record = await getStatePersist(db);
      console.log('Persisted field count:', Object.keys(record || {}).length);
    }
  }

  function useStatePersist(db, key, value) {
    // As with useState, an inline default is sampled once per identity.
    const initial = useMemo(() => {
      checkName(db);
      return snapshot(field(key, value));
    }, [db, key]);
    const [state, setState] = useState(null);

    useEffect(() => {
      const subscribers = listeners.get(db) || new Set();
      listeners.set(db, subscribers);
      const notify = record => setState({ initial, record, ready: true, error: null });
      subscribers.add(notify);

      enqueue(db, async () => {
        const record = await read(db);
        if (!subscribers.has(notify)) return;
        if (record === null) {
          await commit(db, initial);
        } else {
          notify(record);
        }
      }).catch(error => {
        if (subscribers.has(notify)) {
          setState({ initial, record: initial, ready: false, error });
        }
      });

      return () => {
        subscribers.delete(notify);
        if (!subscribers.size) listeners.delete(db);
      };
    }, [db, initial]);

    const current = state && state.initial === initial ? state : null;
    return [
      current ? current.record : initial,
      setStatePersist,
      { ready: current ? current.ready : false, error: current ? current.error : null },
    ];
  }

  return {
    useStatePersist,
    getStatePersist,
    setStatePersist,
    removeStatePersist,
    clearStatePersist,
    debugStatePersist,
  };
}

module.exports = { createStatePersist };
