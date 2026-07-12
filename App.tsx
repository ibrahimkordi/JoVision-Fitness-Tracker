import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import FitnessScreen from './FitnessProject/FitnessScreen';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <FitnessScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f7' }
});