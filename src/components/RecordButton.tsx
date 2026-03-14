import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';
import { colors, spacing, fontSize } from '../theme';

interface Props {
  isRecording: boolean;
  duration: number;
  onPress: () => void;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function RecordButton({ isRecording, duration, onPress }: Props) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.outerRing,
          isRecording && styles.outerRingRecording,
          { transform: [{ scale: pulseAnim }] },
        ]}
      >
        <TouchableOpacity
          style={[styles.button, isRecording && styles.buttonRecording]}
          onPress={onPress}
          activeOpacity={0.7}
        >
          {isRecording ? (
            <View style={styles.stopIcon} />
          ) : (
            <View style={styles.micIcon}>
              <Text style={styles.micText}>●</Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      <Text style={styles.label}>
        {isRecording ? formatDuration(duration) : 'Tap to record'}
      </Text>

      {isRecording && (
        <Text style={styles.hint}>Tap to stop</Text>
      )}
    </View>
  );
}

const BUTTON_SIZE = 88;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
  },
  outerRing: {
    width: BUTTON_SIZE + 24,
    height: BUTTON_SIZE + 24,
    borderRadius: (BUTTON_SIZE + 24) / 2,
    borderWidth: 3,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRingRecording: {
    borderColor: colors.recordingLight,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRecording: {
    backgroundColor: colors.recording,
  },
  stopIcon: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  micIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micText: {
    color: '#FFFFFF',
    fontSize: 32,
  },
  label: {
    fontSize: fontSize.lg,
    color: colors.text,
    fontWeight: '500',
  },
  hint: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
  },
});
