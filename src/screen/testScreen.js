import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import CameraModule from '../native/NativeCamera';

const TestScreen = () => {
  const [isOpeningCamera, setIsOpeningCamera] = useState(false);
  const platformName = Platform.OS === 'ios' ? 'iOS' : 'Android';

  const openCamera = async () => {
    try {
      setIsOpeningCamera(true);
      const res = await CameraModule.openCamera();
      Alert.alert('Native module response', res);
    } catch (error) {
      Alert.alert('Camera error', error?.message ?? 'Something went wrong');
    } finally {
      setIsOpeningCamera(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>TurboModule</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{platformName}</Text>
            </View>
          </View>

          <Text style={styles.title}>Native Camera Demo</Text>
          <Text style={styles.subtitle}>
            This screen demonstrates a React Native native module working on both
            Android and iOS through the same JavaScript API.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>What this proves</Text>
          <View style={styles.featureList}>
            <FeatureItem text="JS calls a native module named `CameraModule`." />
            <FeatureItem text="Android launches the camera intent natively." />
            <FeatureItem text="iOS presents the camera picker natively." />
            <FeatureItem text="The same JS function works on both platforms." />
          </View>
        </View>

        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>JS API</Text>
          <Text style={styles.codeLine}>CameraModule.openCamera()</Text>
          <Text style={styles.codeHint}>
            Promise-based native bridge call returned from TurboModuleRegistry.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open native camera module"
          onPress={openCamera}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}>
          {isOpeningCamera ? (
            <View style={styles.buttonRow}>
              <ActivityIndicator color="#07111f" />
              <Text style={styles.buttonText}>Opening Camera...</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>Open Native Camera</Text>
          )}
        </Pressable>

        <Text style={styles.footer}>
          Built to showcase a custom native module integration in a React Native
          app.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

function FeatureItem({ text }) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.featureDot} />
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#081120',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    gap: 16,
    backgroundColor: '#081120',
  },
  hero: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  badgeText: {
    color: '#d8e4ff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 40,
    marginBottom: 12,
  },
  subtitle: {
    color: '#9fb0cc',
    fontSize: 16,
    lineHeight: 24,
    maxWidth: 560,
  },
  card: {
    backgroundColor: '#101b31',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardLabel: {
    color: '#7ea1ff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  featureList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#7ea1ff',
    marginTop: 6,
  },
  featureText: {
    flex: 1,
    color: '#e8eefc',
    fontSize: 15,
    lineHeight: 22,
  },
  codeCard: {
    backgroundColor: '#f5f7ff',
    borderRadius: 24,
    padding: 20,
  },
  codeLabel: {
    color: '#42506d',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  codeLine: {
    color: '#07111f',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  codeHint: {
    color: '#4c5a75',
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    marginTop: 8,
    borderRadius: 18,
    backgroundColor: '#7ea1ff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  buttonText: {
    color: '#07111f',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  footer: {
    color: '#7d8fae',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    paddingBottom: 12,
  },
});

export default TestScreen;
