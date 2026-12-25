# React-Native Hooks Persist

<img src="demo/images/hook.webp" alt="" align="left" height="250">

React Native Hooks Persist with Async Storage

![language](https://img.shields.io/github/languages/top/rcerrejon/react-native-hooks-persist.svg)

[![All Contributors](https://img.shields.io/badge/all_contributors-1-orange.svg?style=flat-square)](#contributors)

![NPM](https://img.shields.io/npm/l/react-native-hooks-persist.svg)

![GitHub issues](https://img.shields.io/github/issues-raw/rcerrejon/react-native-hooks-persist.svg)

![GitHub stars](https://img.shields.io/github/stars/rcerrejon/react-native-hooks-persist.svg?style=social)

## Install

For an app already using the community AsyncStorage package, the main entry point uses that same storage and reads existing records in place.

```sh
npm install react-native-hooks-persist @react-native-community/async-storage@1
```

For a new app using the maintained AsyncStorage package, install it alongside this library and create one shared persistence instance at module scope. Follow the native setup instructions for your React Native version. [AsyncStorage installation](https://github.com/react-native-async-storage/async-storage#installation)

```sh
npm install react-native-hooks-persist @react-native-async-storage/async-storage@3
```

```js
// preferences.js
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { createStatePersist } from 'react-native-hooks-persist/createStatePersist';

export const preferences = createStatePersist(createAsyncStorage('preferences'));
```

The factory accepts any adapter with asynchronous `getItem`, `setItem`, and `removeItem` methods. Use an adapter backed by secure storage for credentials. AsyncStorage stores values unencrypted. [React Native security guide](https://reactnative.dev/docs/security#async-storage)

## Use the hook

```jsx
import React from 'react';
import { Alert, Button, Text } from 'react-native';
import { useStatePersist } from 'react-native-hooks-persist';

function ColorPreference() {
  const [prefs, setPrefs, { ready, error }] =
    useStatePersist('settings', 'color', 'Red');

  if (error) return <Text>Could not load preferences.</Text>;
  if (!ready) return <Text>Loading preferences…</Text>;

  const chooseBlue = async () => {
    try {
      await setPrefs('settings', 'color', 'Blue');
    } catch {
      Alert.alert('Could not save the color.');
    }
  };

  return <Button title={prefs.color || 'Choose color'} onPress={chooseBlue} />;
}
```

With a custom adapter, call `preferences.useStatePersist` and the other methods on the same instance. Existing two-element destructuring still works. The third element reports initial loading and hydration errors. Each hook starts with its supplied default and writes it only when the whole database record is absent. Changing the database or field loads the record again.

## Work outside React

```js
import {
  getStatePersist, setStatePersist, removeStatePersist,
} from 'react-native-hooks-persist';

async function updatePreferences() {
  await setStatePersist('settings', { color: 'Blue', notifications: false });
  const saved = await getStatePersist('settings');
  await removeStatePersist('settings', 'color');
  return saved;
}

```

| Method | Behavior |
| --- | --- |
| `getStatePersist(db)` | Reads the full object. Resolves to `null` when absent. |
| `setStatePersist(db, key, value)` | Writes one field. The hook setter accepts the same arguments. |
| `setStatePersist(db, fields)` | Shallow-merges several fields in one read and one write. |
| `removeStatePersist(db, key)` | Removes one field. Removing the last field leaves an empty object. |
| `clearStatePersist(db)` | Deletes the named record, including an unreadable record. Mounted hooks receive an empty object. A future mount can seed the database again. |
| `debugStatePersist(db)` | Logs the field count in React Native development builds. Production calls skip storage and logging. |

Mutations return promises and notify mounted hooks after storage confirms the change. Handle rejections where your app can report or retry a failed operation. Calls using the same instance and database execute in invocation order. Different databases can progress independently. Other instances, processes, and direct adapter writes are outside that ordering guarantee.

Each database occupies one storage key containing one JSON object. Group related changes into a single patch and use separate database names for large, independently updated records. Supply JSON-compatible values and nonempty string names. The library rejects reserved property names (`__proto__`, `constructor`, and `prototype`) anywhere in a record. Reads and edits of malformed or reserved-key records reject and preserve the stored bytes.

## Development

Run `npm ci` and `npm test` at the repository root with Node.js 20 or newer. The suite exercises storage failures, concurrency, React hook lifecycle behavior, and the public TypeScript declarations.

### Run the demo

The [Expo demo](demo/) uses the local library with React Native 0.88 and the AsyncStorage version bundled with Expo Go for SDK 58. Use Node.js 22.13+ on the 22.x line or Node.js 24.3+ on the 24.x line.

```sh
cd demo
npm ci
npm start
```

Open the project in a compatible Expo Go client, or run `npm run web` for the browser. Choose a number and a color, reload, and tap the `</>` button to inspect the JSON for `globalStorage`. The two backspace buttons clear their respective fields. **4 + Black** writes both fields at once. In development the inspector can also log the field count.

The demo installs a copy of the parent package with `file:..` and `install-links=true` to keep React resolution local to the app. Run `npm ci` in `demo/` again after changing the library.

Run `npm run typecheck` for TypeScript checks. To run the browser tests, install Chromium once with `npx playwright install chromium` and run `npm test` in `demo/`.

<img src="demo/images/scrsht01.png" alt="Color and number selection in the demo app" height="400">

---

Baked with Love ♥ from Cologne & Huelva

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore -->
<table>
  <tr>
    <td align="center"><a href="https://github.com/Yaxian"><img src="https://avatars1.githubusercontent.com/u/9707805?v=4" width="100px;" alt="Yaxian"/><br /><sub><b>Yaxian</b></sub></a><br /><a href="https://github.com/rcerrejon/react-native-hooks-persist/commits?author=Yaxian" title="Code">💻</a></td>
  </tr>
</table>

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!
