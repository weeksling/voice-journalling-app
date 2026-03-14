import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, fontSize, borderRadius } from '../theme';

interface Props {
  title: string;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

export function Section({
  title,
  children,
  collapsible = false,
  defaultCollapsed = false,
}: Props) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const header = (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      {collapsible && (
        <Text style={styles.toggle}>{collapsed ? '▸' : '▾'}</Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {collapsible ? (
        <TouchableOpacity onPress={() => setCollapsed(!collapsed)}>
          {header}
        </TouchableOpacity>
      ) : (
        header
      )}
      {!collapsed && <View style={styles.content}>{children}</View>}
    </View>
  );
}

/** Renders a list of string items as simple chips. */
export function ChipList({ items, emptyText }: { items: string[]; emptyText?: string }) {
  if (items.length === 0) {
    return emptyText ? (
      <Text style={styles.emptyText}>{emptyText}</Text>
    ) : null;
  }

  return (
    <View style={styles.chipContainer}>
      {items.map((item, i) => (
        <View key={`${item}-${i}`} style={styles.chip}>
          <Text style={styles.chipText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Renders a list of string items as bullet points. */
export function BulletList({ items, emptyText }: { items: string[]; emptyText?: string }) {
  if (items.length === 0) {
    return emptyText ? (
      <Text style={styles.emptyText}>{emptyText}</Text>
    ) : null;
  }

  return (
    <View style={styles.bulletContainer}>
      {items.map((item, i) => (
        <View key={`${item}-${i}`} style={styles.bulletRow}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  toggle: {
    fontSize: fontSize.md,
    color: colors.textTertiary,
  },
  content: {
    gap: spacing.xs,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.chipBg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  chipText: {
    fontSize: fontSize.sm,
    color: colors.text,
  },
  bulletContainer: {
    gap: spacing.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  bullet: {
    fontSize: fontSize.md,
    color: colors.accent,
    lineHeight: 22,
  },
  bulletText: {
    fontSize: fontSize.md,
    color: colors.text,
    lineHeight: 22,
    flex: 1,
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    fontStyle: 'italic',
  },
});
