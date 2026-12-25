import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createStatePersist } from 'react-native-hooks-persist/createStatePersist';
import { Icon } from './Icon';

const { useStatePersist, removeStatePersist, clearStatePersist, debugStatePersist } =
  createStatePersist(AsyncStorage);
const db = 'globalStorage';
const colors = { Red: '#ef5963', Green: '#1aae83', Blue: '#417df6', Black: '#232738' };
const surface = '#e8eef5';
const accent = '#5656cc';
const ink = '#313c54';
const muted = '#596981';
const raised = '-6px -6px 12px #ffffff, 6px 6px 12px #c5cfdc';
const inset = 'inset 4px 4px 8px #c1ccda, inset -4px -4px 8px #ffffff';

export default function App() {
  const [attempt, setAttempt] = useState(0);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <Demo key={attempt} retry={() => setAttempt((n) => n + 1)} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Demo({ retry }: { retry: () => void }) {
  const [record, setValue, { ready, error }] = useStatePersist<unknown>(
    db,
    'buttonSelected',
    1
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [expanded, setExpanded] = useState(false);

  async function run(action: () => Promise<void>, message = 'Could not save. Try again.') {
    setBusy(true);
    setFailure('');
    try {
      await action();
    } catch {
      setFailure(message);
    } finally {
      setBusy(false);
    }
  }

  // Older versions used "No" as a placeholder for a missing number.
  const number = typeof record.buttonSelected === 'number' ? record.buttonSelected : null;
  const color = (Object.keys(colors) as Array<keyof typeof colors>).find(
    (key) => key === record.color
  );
  const combined = number === 4 && color === 'Black';

  return (
    <>
      <View style={styles.header}>
        <Icon name="layers" color={accent} size={27} />
        <Text accessibilityRole="header" style={styles.title}>
          Hooks Persist
        </Text>
        {ready && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Storage inspector"
            aria-expanded={expanded}
            onPress={() => setExpanded(!expanded)}
            style={({ pressed }) => [styles.tool, (expanded || pressed) && styles.sunken]}
          >
            <Icon name={expanded ? 'close' : 'code'} color={expanded ? accent : muted} />
          </Pressable>
        )}
      </View>

      {failure ? (
        <Text accessibilityRole="alert" style={styles.failure}>
          {failure}
        </Text>
      ) : null}
      {!ready ? (
        error ? (
          <View style={styles.controls}>
            <Text accessibilityRole="alert" style={styles.failure}>
              Could not load saved state.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.action}
              onPress={retry}
            >
              <Text style={styles.actionText}>Retry</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.link}
              onPress={() => run(() => clearStatePersist(db), 'Could not delete the record.')}
            >
              <Text style={styles.failure}>Delete demo record</Text>
            </Pressable>
          </View>
        ) : (
          <ActivityIndicator size="large" color={accent} />
        )
      ) : (
        <>
          {expanded && (
            <View style={styles.inspector}>
              <Text style={styles.caption}>{db}</Text>
              <Text selectable style={styles.code}>
                {JSON.stringify(record, null, 2)}
              </Text>
              {__DEV__ && (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  style={styles.link}
                  onPress={() => run(() => debugStatePersist(db), 'Could not inspect storage.')}
                >
                  <Text style={styles.actionText}>Log field count</Text>
                </Pressable>
              )}
            </View>
          )}

          <View
            style={styles.dial}
            accessible
            accessibilityRole="image"
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${number ?? 'No number'}, ${color ?? 'No color'}. ${busy ? 'Working' : failure ? 'Storage error' : 'Saved'}`}
          >
            <View style={styles.groove}>
              <View style={[styles.face, { borderColor: color ? colors[color] : '#cdd8e6' }]}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.2}
                  style={styles.readout}
                >
                  {number ?? '–'}
                </Text>
                <View style={styles.status}>
                  {busy ? (
                    <ActivityIndicator color={accent} />
                  ) : failure ? null : (
                    <>
                      <Icon name="check" color={muted} size={16} />
                      <Text style={styles.caption}>Saved</Text>
                    </>
                  )}
                </View>
              </View>
            </View>
          </View>

          <View style={styles.controls}>
            <Choices
              label="number"
              options={[1, 2, 3]}
              selected={number}
              busy={busy}
              select={(n) => run(() => setValue(db, 'buttonSelected', n))}
              remove={() => run(() => removeStatePersist(db, 'buttonSelected'))}
            />
            <Choices
              label="color"
              options={['Red', 'Green', 'Blue']}
              selected={color}
              busy={busy}
              select={(c) => run(() => setValue(db, 'color', c))}
              remove={() => run(() => removeStatePersist(db, 'color'))}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set 4 & Black"
              aria-pressed={combined}
              accessibilityState={{ selected: combined }}
              disabled={busy}
              style={({ pressed }) => [styles.action, (pressed || combined) && styles.sunken]}
              onPress={() => run(() => setValue(db, { buttonSelected: 4, color: 'Black' }))}
            >
              <Text style={styles.actionText}>4</Text>
              <Text style={styles.plus}>+</Text>
              <View style={styles.black} />
              <Text style={styles.actionText}>Black</Text>
            </Pressable>
          </View>
        </>
      )}
    </>
  );
}

type Choice = number | keyof typeof colors;

function Choices({
  label,
  options,
  selected,
  busy,
  select,
  remove,
}: {
  label: 'number' | 'color';
  options: Choice[];
  selected?: Choice | null;
  busy: boolean;
  select: (value: Choice) => void;
  remove: () => void;
}) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const active = selected === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={String(option)}
            aria-pressed={active}
            accessibilityState={{ selected: active }}
            disabled={busy}
            onPress={() => select(option)}
            style={({ pressed }) => [styles.key, (active || pressed) && styles.sunken]}
          >
            {typeof option === 'number' ? (
              <Text style={[styles.digit, active && styles.selected]}>{option}</Text>
            ) : (
              <View style={[styles.sample, { backgroundColor: colors[option] }]}>
                {active && <Icon name="check" color="white" size={19} />}
              </View>
            )}
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label}`}
        disabled={busy || selected == null}
        onPress={remove}
        style={({ pressed }) => [styles.key, pressed && styles.sunken]}
      >
        <Icon name="remove" size={22} color={selected == null ? '#9aa9bd' : muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: surface },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 26, paddingVertical: 36 },
  content: { width: '100%', maxWidth: 350, gap: 42, marginVertical: 'auto' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 },
  title: { flex: 1, fontSize: 21, fontWeight: '700', letterSpacing: -0.6, color: ink },
  tool: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: surface,
    boxShadow: raised,
  },
  dial: {
    alignSelf: 'center',
    width: 228,
    height: 228,
    padding: 14,
    borderRadius: 114,
    backgroundColor: surface,
    boxShadow: '-12px -12px 24px #ffffff, 12px 12px 24px #c1cbd9',
  },
  groove: {
    flex: 1,
    padding: 9,
    borderRadius: 100,
    backgroundColor: surface,
    boxShadow: inset,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 91,
    backgroundColor: surface,
    borderWidth: 4,
    boxShadow: raised,
  },
  readout: {
    color: ink,
    fontSize: 78,
    lineHeight: 88,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 24 },
  caption: { fontSize: 14, color: muted, fontWeight: '500' },
  controls: { gap: 23 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 17 },
  key: {
    flex: 1,
    aspectRatio: 1,
    minHeight: 46,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: surface,
    boxShadow: raised,
  },
  digit: { color: ink, fontSize: 24, fontWeight: '600' },
  selected: { color: accent, fontWeight: '800' },
  sample: {
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.38), inset -2px -2px 4px rgba(0,0,0,0.12)',
  },
  action: {
    flexDirection: 'row',
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 21,
    backgroundColor: surface,
    boxShadow: raised,
  },
  black: { width: 17, height: 17, borderRadius: 9, backgroundColor: colors.Black },
  plus: { fontSize: 20, color: muted, marginHorizontal: 4 },
  actionText: { color: ink, fontSize: 17, fontWeight: '600' },
  sunken: { boxShadow: inset, backgroundColor: '#e3eaf3' },
  inspector: {
    borderRadius: 20,
    boxShadow: inset,
    padding: 20,
    gap: 10,
    backgroundColor: surface,
  },
  link: { justifyContent: 'center', alignItems: 'center', minHeight: 44 },
  code: { color: ink, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  failure: { textAlign: 'center', color: '#ab2134', fontSize: 15, fontWeight: '600' },
});
