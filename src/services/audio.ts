import { Audio } from 'expo-av';
import { Paths, Directory, File } from 'expo-file-system';

let currentRecording: Audio.Recording | null = null;
let currentSound: Audio.Sound | null = null;

export async function requestPermissions(): Promise<boolean> {
  const { granted } = await Audio.requestPermissionsAsync();
  return granted;
}

export async function startRecording(): Promise<void> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  currentRecording = recording;
}

/** Stops recording and returns the local file URI of the .m4a file. */
export async function stopRecording(): Promise<string> {
  if (!currentRecording) throw new Error('No active recording');

  await currentRecording.stopAndUnloadAsync();
  await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

  const uri = currentRecording.getURI();
  currentRecording = null;

  if (!uri) throw new Error('Recording produced no file');

  // Move to a persistent location so it survives app restarts
  const recordingsDir = new Directory(Paths.document, 'recordings');
  if (!recordingsDir.exists) {
    recordingsDir.create();
  }

  const filename = `recording-${Date.now()}.m4a`;
  const source = new File(uri);
  const dest = new File(recordingsDir, filename);
  source.move(dest);

  return dest.uri;
}

export async function getRecordingDuration(): Promise<number> {
  if (!currentRecording) return 0;
  const status = await currentRecording.getStatusAsync();
  return status.isRecording ? status.durationMillis : 0;
}

export async function playAudio(uri: string): Promise<Audio.Sound> {
  if (currentSound) {
    await currentSound.unloadAsync();
  }
  const { sound } = await Audio.Sound.createAsync({ uri });
  currentSound = sound;
  await sound.playAsync();
  return sound;
}

export async function stopPlayback(): Promise<void> {
  if (currentSound) {
    await currentSound.stopAsync();
    await currentSound.unloadAsync();
    currentSound = null;
  }
}
