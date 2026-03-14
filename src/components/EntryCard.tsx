import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { JournalEntry } from '../db/types';
import { colors, spacing, fontSize, borderRadius } from '../theme';

interface Props {
  entry: JournalEntry;
  onPress: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusBadge(status: string) {
  if (status === 'complete') return null;
  const label =
    status === 'error' ? 'Failed' :
    status === 'transcribing' ? 'Transcribing...' :
    status === 'processing' ? 'Processing...' : 'Recording...';
  const isError = status === 'error';
  return (
    <View style={[styles.badge, isError && styles.badgeError]}>
      <Text style={[styles.badgeText, isError && styles.badgeTextError]}>
        {label}
      </Text>
    </View>
  );
}

export function EntryCard({ entry, onPress }: Props) {
  const title = entry.title || 'Untitled entry';
  const preview = entry.summary || entry.transcript?.slice(0, 120) || '';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {statusBadge(entry.processingStatus)}
      </View>
      <Text style={styles.date}>{formatDate(entry.createdAt)}</Text>
      {preview ? (
        <Text style={styles.preview} numberOfLines={2}>
          {preview}
        </Text>
      ) : null}
      {entry.topics.length > 0 && (
        <View style={styles.topics}>
          {entry.topics.slice(0, 4).map((t) => (
            <View key={t} style={styles.topicChip}>
              <Text style={styles.topicText}>{t}</Text>
            </View>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  date: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
  },
  preview: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  badge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  badgeError: {
    backgroundColor: colors.errorLight,
  },
  badgeText: {
    fontSize: fontSize.xs,
    color: colors.accent,
    fontWeight: '500',
  },
  badgeTextError: {
    color: colors.error,
  },
  topics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  topicChip: {
    backgroundColor: colors.chipBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  topicText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
});
