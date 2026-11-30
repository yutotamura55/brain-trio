import { StatusBar } from 'expo-status-bar';
import Storage from 'expo-sqlite/kv-store';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppRoot } from './src/AppRoot';

const random = () => Math.random();
const now = () => Date.now();

export default function App() {
  return (
    <SafeAreaProvider>
      <AppRoot storage={Storage} random={random} now={now} />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
