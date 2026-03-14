import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEntries } from '../../src/context/EntriesContext';
import { Section, ChipList, BulletList } from '../../src/components/Section';
import { ProcessingStatusView } from '../../src/components/ProcessingStatus';
import * as db from '../../src/db/database';
import * as audioService from '../../src/services/audio';
import { retryPipeline } from '../../src/services/pipeline';
import { colors, spacing, fontSize, borderRadius } from '../../src/theme';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getEntryById, updateEntryInState, removeEntry, refresh } = useEntries();
  const router = useRouter();
  const entry = getEntryById(id!);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [editingJournal, setEditingJournal] = useState(false);
  const [journalDraft, setJournalDraft] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    // Refresh from DB on mount in case data is stale
    refresh();
  }, []);

  const handleSaveTitle = useCallback(async () => {
    if (!entry) return;
    await db.updateEntry(entry.id, { title: titleDraft });
    updateEntryInState(entry.id, { title: titleDraft });
    setEditingTitle(false);
  }, [entry, titleDraft, updateEntryInState]);

  const handleSaveJournal = useCallback(async () => {
    if (!entry) return;
    await db.updateEntry(entry.id, { journalEntry: journalDraft });
    updateEntryInState(entry.id, { journalEntry: journalDraft });
    setEditingJournal(false);
  }, [entry, journalDraft, updateEntryInState]);

  const handlePlayback = useCallback(async () => {
    if (!entry) return;
    if (isPlaying) {
      await audioService.stopPlayback();
      setIsPlaying(false);
    } else {
      try {
        const sound = await audioService.playAudio(entry.audioUri);
        setIsPlaying(true);
        sound.setOnPlaybackStatusUpdate((status) => {
          if ('didJustFinish' in status && status.didJustFinish) {
            setIsPlaying(false);
          }
        });
      } catch {
        Alert.alert('Playback error', 'Could not play audio file.');
      }
    }
  }, [entry, isPlaying]);

  const handleRetry = useCallback(async () => {
    if (!entry) return;
    setRetrying(true);
    try {
      await retryPipeline(entry, (entryId, updates) => {
        updateEntryInState(entryId, updates);
      });
    } catch {
      // Error state set by pipeline
    } finally {
      setRetrying(false);
    }
  }, [entry, updateEntryInState]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete entry?',
      'This will permanently remove this journal entry.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeEntry(id!);
            router.back();
          },
        },
      ]
    );
  }, [id, removeEntry, router]);

  if (!entry) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const isProcessing =
    entry.processingStatus === 'transcribing' ||
    entry.processingStatus === 'processing';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* Title */}
      <View style={styles.titleSection}>
        {editingTitle ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.titleInput}
              value={titleDraft}
              onChangeText={setTitleDraft}
              autoFocus
              placeholder="Entry title"
              placeholderTextColor={colors.textTertiary}
            />
            <TouchableOpacity onPress={handleSaveTitle}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setEditingTitle(false)}>
              <Text style={styles.cancelButton}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => {
              setTitleDraft(entry.title || '');
              setEditingTitle(true);
            }}
          >
            <Text style={styles.title}>
              {entry.title || 'Untitled entry'}
            </Text>
          </TouchableOpacity>
        )}
        <Text style={styles.date}>{formatDate(entry.createdAt)}</Text>
      </View>

      {/* Audio playback */}
      <TouchableOpacity style={styles.playButton} onPress={handlePlayback}>
        <Text style={styles.playIcon}>{isPlaying ? '■' : '▶'}</Text>
        <Text style={styles.playLabel}>
          {isPlaying ? 'Stop playback' : 'Play recording'}
        </Text>
      </TouchableOpacity>

      {/* Processing status (if still processing or errored) */}
      {(isProcessing || entry.processingStatus === 'error') && (
        <View>
          <ProcessingStatusView
            status={entry.processingStatus}
            error={entry.error}
          />
          {entry.processingStatus === 'error' && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetry}
              disabled={retrying}
            >
              <Text style={styles.retryText}>
                {retrying ? 'Retrying...' : 'Retry processing'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Summary */}
      {entry.summary && (
        <Section title="Summary">
          <Text style={styles.bodyText}>{entry.summary}</Text>
        </Section>
      )}

      {/* Topics */}
      {entry.topics.length > 0 && (
        <Section title="Topics">
          <ChipList items={entry.topics} />
        </Section>
      )}

      {/* Journal Entry */}
      {entry.journalEntry && (
        <Section title="Journal Entry">
          {editingJournal ? (
            <View style={styles.editArea}>
              <TextInput
                style={styles.journalInput}
                value={journalDraft}
                onChangeText={setJournalDraft}
                multiline
                autoFocus
                textAlignVertical="top"
              />
              <View style={styles.editActions}>
                <TouchableOpacity onPress={handleSaveJournal}>
                  <Text style={styles.saveButton}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setEditingJournal(false)}>
                  <Text style={styles.cancelButton}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setJournalDraft(entry.journalEntry || '');
                setEditingJournal(true);
              }}
            >
              <Text style={styles.bodyText}>{entry.journalEntry}</Text>
              <Text style={styles.editHint}>Tap to edit</Text>
            </TouchableOpacity>
          )}
        </Section>
      )}

      {/* Extracted items */}
      {entry.extractedTodos.length > 0 && (
        <Section title="Action Items">
          <BulletList items={entry.extractedTodos} />
        </Section>
      )}

      {entry.extractedFollowups.length > 0 && (
        <Section title="Follow-ups">
          <BulletList items={entry.extractedFollowups} />
        </Section>
      )}

      {entry.extractedPeople.length > 0 && (
        <Section title="People Mentioned">
          <ChipList items={entry.extractedPeople} />
        </Section>
      )}

      {entry.extractedProjects.length > 0 && (
        <Section title="Projects">
          <ChipList items={entry.extractedProjects} />
        </Section>
      )}

      {entry.extractedEvents.length > 0 && (
        <Section title="Events & Commitments">
          <BulletList items={entry.extractedEvents} />
        </Section>
      )}

      {/* Raw transcript */}
      {entry.transcript && (
        <Section title="Raw Transcript" collapsible defaultCollapsed>
          <Text style={styles.transcript}>{entry.transcript}</Text>
        </Section>
      )}

      {/* Delete */}
      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteText}>Delete entry</Text>
      </TouchableOpacity>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  titleSection: {
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 34,
  },
  date: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  titleInput: {
    flex: 1,
    fontSize: fontSize.xl,
    fontWeight: '600',
    color: colors.text,
    borderBottomWidth: 2,
    borderBottomColor: colors.accent,
    paddingVertical: spacing.xs,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  playIcon: {
    fontSize: fontSize.sm,
    color: colors.accent,
  },
  playLabel: {
    fontSize: fontSize.sm,
    color: colors.accent,
    fontWeight: '500',
  },
  bodyText: {
    fontSize: fontSize.md,
    color: colors.text,
    lineHeight: 26,
  },
  transcript: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  editArea: {
    gap: spacing.sm,
  },
  journalInput: {
    fontSize: fontSize.md,
    color: colors.text,
    lineHeight: 26,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    minHeight: 200,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  editHint: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  saveButton: {
    fontSize: fontSize.md,
    color: colors.accent,
    fontWeight: '600',
  },
  cancelButton: {
    fontSize: fontSize.md,
    color: colors.textTertiary,
  },
  retryButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: fontSize.sm,
  },
  deleteButton: {
    alignSelf: 'center',
    paddingVertical: spacing.md,
  },
  deleteText: {
    color: colors.error,
    fontSize: fontSize.sm,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
