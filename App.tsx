import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { usePqcConnection, type PqcStatus } from 'react-native-pqc-connection';

// Android emulators reach the host machine at 10.0.2.2; iOS simulators share localhost.
const LOCAL_CLASSICAL = Platform.OS === 'android' ? 'https://10.0.2.2:8443' : 'https://localhost:8443';

const TARGETS = [
  { title: 'Cloudflare trace (public)', host: 'https://www.cloudflare.com' },
  { title: 'Classical-only server (local)', host: LOCAL_CLASSICAL },
  { title: 'No trace endpoint', host: 'https://github.com' },
];

const PRESENTATION: Record<PqcStatus, { label: string; detail: string; color: string }> = {
  compatible: {
    label: 'PQC compatible',
    detail: 'Hybrid key exchange (X25519MLKEM768) was negotiated',
    color: '#0B6E4F',
  },
  'not-compatible': {
    label: 'Not compatible',
    detail: 'Fell back to classical',
    color: '#8A5300',
  },
  unknown: {
    label: 'Unknown',
    detail: "Couldn't be determined",
    color: '#4A5568',
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <ScrollView contentContainerStyle={s.content}>
          <Text style={s.title}>PQC connection type</Text>
          <Text style={s.subtitle}>
            One usePqcConnection() hook per host. Unknown until a probe confirms the group.
          </Text>
          {TARGETS.map(target => (
            <HostCard key={target.host} title={target.title} host={target.host} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function HostCard({ title, host }: { title: string; host: string }) {
  const { status, info, isChecking, refresh } = usePqcConnection(host);
  const view = PRESENTATION[status];
  const meta = isChecking
    ? 'Probing…'
    : status === 'unknown'
      ? `reason=${info.reason ?? 'unknown'} · error=${info.error ?? 'none'} · probe=${info.source ?? 'none'}`
      : `kex=${info.kex} · ${info.tls ?? 'TLS ?'} · ${info.checkedAt}`;

  return (
    <View style={s.card}>
      <View style={s.headerRow}>
        <View style={s.headerText}>
          <Text style={s.cardTitle}>{title}</Text>
          <Text selectable style={s.host}>{host}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={refresh}
          disabled={isChecking}
          style={[s.button, isChecking && s.buttonDisabled]}
        >
          <Text style={s.buttonText}>{isChecking ? 'Checking…' : 'Check again'}</Text>
        </Pressable>
      </View>

      <View style={[s.badge, { backgroundColor: view.color }]}>
        <Text style={s.badgeTitle}>{view.label}</Text>
        <Text style={s.badgeDetail}>{view.detail}</Text>
      </View>

      <Text selectable style={s.meta}>{meta}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 26, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 14, color: '#4B5563' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  host: { fontSize: 12, color: '#1D3A8A' },
  button: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#1D3A8A' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  badge: { borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  badgeTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '700' },
  badgeDetail: { color: '#FFFFFF', fontSize: 13 },
  meta: { fontSize: 11, color: '#4B5563' },
});
