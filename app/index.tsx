import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { RecordButton } from '../src/components/RecordButton';
import { ProcessingStatusView } from '../src/components/ProcessingStatus';
import { useEntries } from '../src/context/EntriesContext';
import * as audio from '../src/services/audio';
import { runPipeline } from '../src/services/pipeline';
import { ProcessingStatus } from '../src/db/types';
import { colors, spacing, fontSize } from '../src/theme';

export default function RecordScreen() {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus | null>(null);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const router = useRouter();
  const { addEntry, updateEntryInState } = useEntries();

  // Duration timer
  useEffect(() => {
    if (isRecording) {
      const start = Date.now();
      timerRef.current = setInterval(() => {
        setDuration(Date.now() - start);
      }, 200);
      return () => clearInterval(timerRef.current);
    } else {
      setDuration(0);
    }
  }, [isRecording]);

  const handlePress = useCallback(async () => {
    if (isRecording) {
      // Stop recording and process
      setIsRecording(false);
      try {
        const audioUri = await audio.stopRecording();
        setProcessingStatus('transcribing');

        await runPipeline(audioUri, (id, updates) => {
          if (!processingId) setProcessingId(id);

          // Keep entries context in sync
          if (updates.id) {
            addEntry(updates as any);
          } else {
            updateEntryInState(id, updates);
          }

          if (updates.processingStatus) {
            setProcessingStatus(updates.processingStatus);
          }
          if (updates.error) {
            setProcessingError(updates.error);
          }

          // Navigate to the entry when complete
          if (updates.processingStatus === 'complete') {
            setTimeout(() => {
              setProcessingStatus(null);
              setProcessingError(null);
              setProcessingId(null);
              router.push(`/entries/${id}`);
            }, 600);
          }
        });
      } catch (err) {
        // Error state is already set by the pipeline callback
        console.error('Pipeline error:', err);
      }
    } else {
      // Start recording
      const granted = await audio.requestPermissions();
      if (!granted) {
        Alert.alert(
          'Permission needed',
          'Voice Journal needs microphone access to record your entries.'
        );
        return;
      }
      setProcessingStatus(null);
      setProcessingError(null);
      setProcessingId(null);
      try {
        await audio.startRecording();
        setIsRecording(true);
      } catch (err) {
        Alert.alert('Recording error', 'Could not start recording. Please try again.');
        console.error('Start recording error:', err);
      }
    }
  }, [isRecording, addEntry, updateEntryInState, router, processingId]);

  return (
    <View style={styles.container}>
      <View style={styles.spacer} />

      <View style={styles.center}>
        <RecordButton
          isRecording={isRecording}
          duration={duration}
          onPress={handlePress}
        />
      </View>

      <View style={styles.bottom}>
        {processingStatus && processingStatus !== 'recording' && (
          <ProcessingStatusView
            status={processingStatus}
            error={processingError}
          />
        )}

        {!isRecording && !processingStatus && (
          <Text style={styles.hint}>
            Record a voice journal entry.{'\n'}
            Your thoughts will be transcribed and organized.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  spacer: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing.lg,
  },
  hint: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
