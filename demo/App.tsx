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
import { Icon, StorageArt } from './Artwork';

const { useStatePersist, removeStatePersist, clearStatePersist, debugStatePersist } =
  createStatePersist(AsyncStorage);
const db = 'globalStorage';
const colors = { Red: '#ef4b54', Green: '#13ad79', Blue: '#3382ff', Black: '#19192c' };
const purple = '#5c42de';
const ink = '#191b33';
const muted = '#656880';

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
  const status = busy
    ? 'Working…'
    : error || failure
      ? 'Storage error'
      : ready
        ? 'Saved locally'
        : 'Loading…';

  return (
    <>
      <View style={styles.row}>
        <View style={styles.inline}>
          <View style={styles.logo}>
            <Icon name="layers" color="white" size={23} />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            Hooks Persist
          </Text>
        </View>
        <View style={styles.inline} accessibilityLiveRegion="polite">
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  error || failure ? '#d93742' : busy || !ready ? muted : '#12aa76',
              },
            ]}
          />
          <Text style={styles.status}>{status}</Text>
        </View>
      </View>
      {failure ? (
        <Text accessibilityRole="alert" style={styles.failure}>
          {failure}
        </Text>
      ) : null}
      {!ready ? (
        error ? (
          <View style={styles.card}>
            <Text accessibilityRole="alert" style={styles.heading}>
              Could not load saved state.
            </Text>
            <Text style={styles.caption}>
              Retry or delete this demo’s stored record to start over.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.primary}
              onPress={retry}
            >
              <Text style={styles.primaryLabel}>Retry</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.center}
              onPress={() => run(() => clearStatePersist(db), 'Could not delete the record.')}
            >
              <Text style={styles.failure}>Delete demo record</Text>
            </Pressable>
          </View>
        ) : (
          <ActivityIndicator size="large" color={purple} />
        )
      ) : (
        <>
          <View style={styles.hero}>
            <View style={styles.art}>
              <StorageArt color={color && colors[color]} />
            </View>
            <View style={styles.summary} accessibilityLiveRegion="polite">
              <Text style={styles.heroTitle}>Saved state</Text>
              <View style={styles.summaryLine}>
                <Text style={styles.label}>Number</Text>
                <Text style={styles.value}>{number ?? 'None'}</Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.label}>Color</Text>
                <View style={styles.inline}>
                  {color && (
                    <View style={[styles.swatch, { backgroundColor: colors[color] }]} />
                  )}
                  <Text style={styles.value}>{color ?? 'None'}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Choices
              label="Number"
              options={[1, 2, 3]}
              selected={number}
              busy={busy}
              select={(n) => run(() => setValue(db, 'buttonSelected', n))}
              remove={() => run(() => removeStatePersist(db, 'buttonSelected'))}
            />
            <View style={styles.divider} />
            <Choices
              label="Color"
              options={['Red', 'Green', 'Blue']}
              selected={color}
              busy={busy}
              select={(c) => run(() => setValue(db, 'color', c))}
              remove={() => run(() => removeStatePersist(db, 'color'))}
            />
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
              onPress={() => run(() => setValue(db, { buttonSelected: 4, color: 'Black' }))}
            >
              <Icon name="layers" color="white" />
              <Text style={styles.primaryLabel}>Set 4 &amp; Black</Text>
            </Pressable>
          </View>

          <View style={styles.inspector}>
            <Pressable
              accessibilityRole="button"
              aria-expanded={expanded}
              style={styles.row}
              onPress={() => setExpanded(!expanded)}
            >
              <View style={styles.inline}>
                <Icon name="code" color={purple} />
                <Text style={styles.action}>Storage inspector</Text>
              </View>
              <Icon name={expanded ? 'up' : 'down'} color={muted} />
            </Pressable>
            {expanded && (
              <>
                <Text style={styles.caption}>{db}</Text>
                <Text selectable style={styles.code}>
                  {JSON.stringify(record, null, 2)}
                </Text>
                {__DEV__ && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    style={styles.center}
                    onPress={() =>
                      run(() => debugStatePersist(db), 'Could not inspect storage.')
                    }
                  >
                    <Text style={styles.action}>Log field count to console</Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
          <Text style={styles.caption}>Reload the app to see your selections persist.</Text>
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
  label: 'Number' | 'Color';
  options: Choice[];
  selected?: Choice | null;
  busy: boolean;
  select: (value: Choice) => void;
  remove: () => void;
}) {
  const disabled = busy || selected == null;
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <View style={styles.inline}>
          <Icon name={label === 'Number' ? 'hash' : 'drop'} color={purple} />
          <Text style={styles.heading}>{label}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label.toLowerCase()}`}
          disabled={disabled}
          onPress={remove}
          style={({ pressed }) => [styles.remove, (disabled || pressed) && styles.pressed]}
        >
          <Icon name="remove" color={muted} size={16} />
          <Text style={styles.removeLabel}>Remove</Text>
        </Pressable>
      </View>
      <View style={styles.options}>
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
              style={({ pressed }) => [
                styles.choice,
                active && styles.active,
                pressed && styles.pressed,
              ]}
            >
              {typeof option === 'string' && (
                <View style={[styles.sample, { backgroundColor: colors[option] }]}>
                  {active && <Icon name="check" color="white" size={15} />}
                </View>
              )}
              <Text
                style={[
                  styles.action,
                  typeof option === 'number' && styles.digit,
                  active && styles.highlight,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f6fb' },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 24 },
  content: { width: '100%', maxWidth: 504, gap: 18, marginVertical: 'auto' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    minHeight: 44,
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: {
    backgroundColor: purple,
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontWeight: '800', color: ink, fontSize: 21, letterSpacing: -0.7 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { fontSize: 13, fontWeight: '500', color: muted },
  hero: {
    borderRadius: 23,
    padding: 22,
    backgroundColor: purple,
    overflow: 'hidden',
    justifyContent: 'center',
    minHeight: 166,
  },
  art: { position: 'absolute', right: '2%', width: '43%', height: '100%' },
  summary: { width: '62%', gap: 12 },
  heroTitle: {
    color: 'white',
    fontSize: 26,
    letterSpacing: -0.7,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  label: { color: '#e6e1ff', fontSize: 15, minWidth: 60 },
  value: { color: 'white', fontWeight: '700', fontSize: 17 },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: 'white' },
  card: {
    padding: 18,
    paddingTop: 10,
    gap: 18,
    borderRadius: 22,
    backgroundColor: 'white',
    borderColor: '#e3e5ef',
    borderWidth: 1,
  },
  group: { gap: 6 },
  heading: { fontSize: 18, fontWeight: '700', color: ink, letterSpacing: -0.4 },
  remove: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 },
  removeLabel: { color: muted, fontSize: 14, fontWeight: '500' },
  options: { flexDirection: 'row', gap: 9, flexWrap: 'wrap' },
  choice: {
    flexGrow: 1,
    flexBasis: 72,
    minHeight: 54,
    gap: 6,
    flexWrap: 'wrap',
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 13,
    backgroundColor: '#f9fafe',
    borderColor: '#e1e3ef',
    borderWidth: 1.5,
  },
  active: { backgroundColor: '#f0edff', borderColor: purple },
  sample: {
    height: 18,
    width: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { color: ink, fontSize: 15, fontWeight: '600' },
  digit: { fontWeight: '700', fontSize: 20 },
  highlight: { color: purple },
  divider: { height: 1, backgroundColor: '#ececf4', marginBottom: -8 },
  primary: {
    backgroundColor: ink,
    borderRadius: 14,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  primaryLabel: { fontSize: 16, fontWeight: '600', color: 'white' },
  pressed: { opacity: 0.55 },
  inspector: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    gap: 8,
    backgroundColor: 'white',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e3e5ef',
  },
  center: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  code: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    padding: 12,
    borderRadius: 10,
    color: ink,
    backgroundColor: '#f5f6fb',
  },
  caption: { textAlign: 'center', color: muted, fontSize: 14, lineHeight: 21 },
  failure: { textAlign: 'center', color: '#b32634', fontSize: 15, fontWeight: '600' },
});
