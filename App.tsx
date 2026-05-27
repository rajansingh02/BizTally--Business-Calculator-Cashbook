import React, { useEffect } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from './app/db/schema';
import { flushDraftToHistory } from './app/db/calculatorRepo';
import AppNavigator from './app/navigation/AppNavigator';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  useEffect(() => {
    initDatabase()
      .then(() => {
        console.log('Database initialized');
        // If the app was closed with a draft calculation, finalize it
        // into history now (per session behavior requirements).
        flushDraftToHistory().catch(() => {});
      })
      .catch(error => {
        console.error('Database init failed:', error);
      });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

export default App;