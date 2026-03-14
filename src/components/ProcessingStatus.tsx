import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { ProcessingStatus as Status } from '../db/types';
import { colors, spacing, fontSize, borderRadius } from '../theme';

interface Props {
  status: Status;
  error?: string | null;
}

const STEPS = [
  { key: 'transcribing', label: 'Transcribing audio...' },
  { key: 'processing', label: 'Analyzing & extracting...' },
  { key: 'complete', label: 'Done!' },
] as const;

export function ProcessingStatusView({ status, error }: Props) {
  if (status === 'recording') return null;

  if (status === 'error') {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorText}>Processing failed</Text>
        {error && <Text style={styles.errorDetail}>{error}</Text>}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {STEPS.map((step) => {
        const stepIndex = STEPS.findIndex((s) => s.key === step.key);
        const currentIndex = STEPS.findIndex((s) => s.key === status);
        const isDone = stepIndex < currentIndex || status === 'complete';
        const isActive = step.key === status && status !== 'complete';

        return (
          <View key={step.key} style={styles.step}>
            {isDone ? (
              <Text style={styles.checkmark}>✓</Text>
            ) : isActive ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <View style={styles.dot} />
            )}
            <Text
              style={[
                styles.stepLabel,
                isDone && styles.stepDone,
                isActive && styles.stepActive,
              ]}
            >
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorContainer: {
    backgroundColor: colors.errorLight,
  },
  errorText: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.error,
  },
  errorDetail: {
    fontSize: fontSize.sm,
    color: colors.error,
    opacity: 0.8,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  checkmark: {
    fontSize: fontSize.md,
    color: colors.accent,
    fontWeight: '700',
    width: 20,
    textAlign: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginHorizontal: 6,
  },
  stepLabel: {
    fontSize: fontSize.md,
    color: colors.textTertiary,
  },
  stepDone: {
    color: colors.accent,
  },
  stepActive: {
    color: colors.text,
    fontWeight: '500',
  },
});
