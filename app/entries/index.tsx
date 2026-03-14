import React from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useEntries } from '../../src/context/EntriesContext';
import { EntryCard } from '../../src/components/EntryCard';
import { JournalEntry } from '../../src/db/types';
import { colors, spacing, fontSize } from '../../src/theme';

export default function HistoryScreen() {
  const { entries, loading, refresh, removeEntry } = useEntries();
  const router = useRouter();

  const handlePress = (entry: JournalEntry) => {
    router.push(`/entries/${entry.id}`);
  };

  const handleLongPress = (entry: JournalEntry) => {
    Alert.alert(
      'Delete entry?',
      'This will permanently remove this journal entry.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeEntry(entry.id),
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            onStartShouldSetResponder={() => true}
            onResponderRelease={() => {}}
          >
            <EntryCard
              entry={item}
              onPress={() => handlePress(item)}
            />
          </View>
        )}
        contentContainerStyle={
          entries.length === 0 ? styles.emptyList : styles.list
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onRefresh={refresh}
        refreshing={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No entries yet</Text>
            <Text style={styles.emptyText}>
              Record your first voice journal entry{'\n'}from the Record tab.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    padding: spacing.lg,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  separator: {
    height: spacing.md,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: fontSize.md,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 24,
  },
});
