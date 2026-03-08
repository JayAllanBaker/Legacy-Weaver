import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';
import {
  queueRecording as queueOffline,
  getPendingCount,
  isOnline as checkOnline,
} from '../utils/offline-queue';

type Props = NativeStackScreenProps<RootStackParamList, 'Session'>;

const WEEK_PROMPTS: Record<number, string[]> = {
  1: [
    "What is your earliest memory?",
    "Describe the home you grew up in.",
    "What were your parents like when you were young?",
  ],
  2: [
    "Who was your best friend growing up?",
    "What was your favorite game or activity?",
    "What did you want to be when you grew up?",
  ],
  3: [
    "What was high school like for you?",
    "Did you have any part-time jobs as a teenager?",
    "What was your first car?",
  ],
  // Add more weeks as needed...
};

const WEEK_THEMES: Record<number, string> = {
  1: 'Early Childhood',
  2: 'Growing Up',
  3: 'Teen Years',
  4: 'Young Adulthood',
  5: 'Love & Family',
  6: 'Career Journey',
  7: 'Parenting',
  8: 'Life Lessons',
  9: 'Challenges',
  10: 'Celebrations',
  11: 'Faith & Values',
  12: 'Legacy & Hope',
};

export default function SessionScreen({ route, navigation }: Props) {
  const { weekId } = route.params;
  const prompts = WEEK_PROMPTS[weekId] || WEEK_PROMPTS[1];
  const weekTheme = WEEK_THEMES[weekId] || 'Your Story';

  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcription, setTranscription] = useState('');
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingAudioUri, setPendingAudioUri] = useState<string | null>(null);
  const [pendingDuration, setPendingDuration] = useState(0);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setupAudio();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync();
      }
    };
  }, []);

  const setupAudio = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
    } catch (error) {
      Alert.alert('Error', 'Could not set up audio recording');
    }
  };

  const startRecording = async () => {
    try {
      setPendingAudioUri(null);
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      setIsPaused(false);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (error) {
      Alert.alert('Error', 'Could not start recording');
    }
  };

  const pauseRecording = async () => {
    if (!recordingRef.current || !isRecording || isPaused) return;
    try {
      await recordingRef.current.pauseAsync();
      if (timerRef.current) clearInterval(timerRef.current);
      setIsPaused(true);
    } catch (error) {
      Alert.alert('Error', 'Could not pause recording');
    }
  };

  const resumeRecording = async () => {
    if (!recordingRef.current || !isRecording || !isPaused) return;
    try {
      await recordingRef.current.startAsync();
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
      setIsPaused(false);
    } catch (error) {
      Alert.alert('Error', 'Could not resume recording');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;

    try {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      setIsPaused(false);

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (uri) {
        setPendingAudioUri(uri);
        setPendingDuration(recordingTime);
      }
    } catch (error) {
      Alert.alert('Error', 'Could not stop recording');
    }
  };

  const confirmSaveRecording = async () => {
    if (!pendingAudioUri) return;
    setIsProcessing(true);

    const online = await checkOnline();

    if (!online) {
      try {
        await queueOffline(
          pendingAudioUri,
          weekId,
          currentPromptIndex,
          prompts[currentPromptIndex],
          weekTheme,
          pendingDuration
        );
        Alert.alert('Saved Offline', 'Your recording will be transcribed and synced when you are back online.');
        setPendingAudioUri(null);
        setPendingDuration(0);
        setRecordingTime(0);
      } catch {
        Alert.alert('Error', 'Could not save recording offline.');
      }
      setIsProcessing(false);
      return;
    }

    try {
      const base64Audio = await FileSystem.readAsStringAsync(pendingAudioUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const transcribeResult = await api.transcribe(base64Audio);

      if (transcribeResult.data?.text) {
        setTranscription(transcribeResult.data.text);

        await api.createRecording({
          weekId,
          promptIndex: currentPromptIndex,
          promptText: prompts[currentPromptIndex],
          transcription: transcribeResult.data.text,
          duration: pendingDuration,
        });

        const followUpResult = await api.generateFollowUp(
          prompts[currentPromptIndex],
          transcribeResult.data.text,
          weekTheme
        );

        if (followUpResult.data?.question) {
          setFollowUpQuestion(followUpResult.data.question);
        }
      } else {
        try {
          await queueOffline(
            pendingAudioUri,
            weekId,
            currentPromptIndex,
            prompts[currentPromptIndex],
            weekTheme,
            pendingDuration
          );
          Alert.alert('Saved Offline', 'Transcription failed, but your recording is saved locally. It will sync later.');
        } catch {
          Alert.alert('Transcription', transcribeResult.data?.error || 'Could not transcribe audio');
        }
      }
    } catch (error) {
      try {
        await queueOffline(
          pendingAudioUri,
          weekId,
          currentPromptIndex,
          prompts[currentPromptIndex],
          weekTheme,
          pendingDuration
        );
        Alert.alert('Saved Offline', 'Network error occurred. Your recording is saved locally and will sync later.');
      } catch {
        Alert.alert('Error', 'Could not process recording. You can try saving again or discard.');
        setIsProcessing(false);
        return;
      }
    }
    setIsProcessing(false);
    setPendingAudioUri(null);
  };

  const discardRecording = () => {
    setPendingAudioUri(null);
    setPendingDuration(0);
    setRecordingTime(0);
    Alert.alert('Discarded', 'Your recording has been discarded.');
  };

  const goToNextPrompt = () => {
    if (currentPromptIndex < prompts.length - 1) {
      setCurrentPromptIndex(currentPromptIndex + 1);
      setTranscription('');
      setFollowUpQuestion('');
    } else {
      // Week complete
      api.updateWeekProgress(weekId, true);
      Alert.alert(
        'Chapter Complete!',
        'Great job recording your memories. Ready to move to the next chapter?',
        [
          { text: 'Back to Dashboard', onPress: () => navigation.goBack() },
        ]
      );
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.weekTitle}>Week {weekId}: {weekTheme}</Text>
        <Text style={styles.promptCounter}>
          Question {currentPromptIndex + 1} of {prompts.length}
        </Text>
      </View>

      <View style={styles.promptCard}>
        <Text style={styles.promptText}>{prompts[currentPromptIndex]}</Text>
      </View>

      <View style={styles.recordingSection}>
        {isProcessing ? (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="large" color="#8B4513" />
            <Text style={styles.processingText}>Processing your recording...</Text>
          </View>
        ) : pendingAudioUri ? (
          <View style={styles.processingContainer}>
            <Text style={styles.recordingTime}>Recording complete — {formatTime(pendingDuration)}</Text>
            <View style={styles.saveDiscardRow}>
              <TouchableOpacity style={styles.discardButton} onPress={discardRecording}>
                <Text style={styles.discardButtonText}>Discard</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={confirmSaveRecording}>
                <Text style={styles.saveButtonText}>Save Recording</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.controlsRow}>
              {isRecording && (
                <TouchableOpacity
                  style={styles.pauseButton}
                  onPress={isPaused ? resumeRecording : pauseRecording}
                >
                  <Text style={styles.pauseButtonText}>{isPaused ? '▶' : '⏸'}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.recordButton, isRecording && styles.recordButtonActive]}
                onPress={isRecording ? stopRecording : startRecording}
              >
                <View style={[styles.recordButtonInner, isRecording && styles.recordButtonInnerActive]} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.recordingTime, isPaused && styles.pausedText]}>
              {isRecording && isPaused ? `${formatTime(recordingTime)} — Paused` : isRecording ? formatTime(recordingTime) : 'Tap to record'}
            </Text>
          </>
        )}
      </View>

      {transcription ? (
        <View style={styles.transcriptionCard}>
          <Text style={styles.transcriptionLabel}>Your Response:</Text>
          <Text style={styles.transcriptionText}>{transcription}</Text>
        </View>
      ) : null}

      {followUpQuestion ? (
        <View style={styles.followUpCard}>
          <Text style={styles.followUpLabel}>Follow-up Question:</Text>
          <Text style={styles.followUpText}>{followUpQuestion}</Text>
          <TouchableOpacity
            style={styles.answerButton}
            onPress={() => {
              // Could add another recording for follow-up
            }}
          >
            <Text style={styles.answerButtonText}>Record Answer</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {transcription && (
        <TouchableOpacity style={styles.nextButton} onPress={goToNextPrompt}>
          <Text style={styles.nextButtonText}>
            {currentPromptIndex < prompts.length - 1 ? 'Next Question' : 'Finish Chapter'}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  weekTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  promptCounter: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  promptCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  promptText: {
    fontSize: 20,
    fontWeight: '500',
    color: '#333',
    lineHeight: 28,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  recordingSection: {
    alignItems: 'center',
    marginVertical: 32,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  pauseButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#8B4513',
  },
  pauseButtonText: {
    fontSize: 20,
  },
  recordButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#8B4513',
  },
  recordButtonActive: {
    borderColor: '#d32f2f',
  },
  recordButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#8B4513',
  },
  recordButtonInnerActive: {
    backgroundColor: '#d32f2f',
    borderRadius: 8,
    width: 32,
    height: 32,
  },
  recordingTime: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
  },
  pausedText: {
    color: '#d97706',
  },
  saveDiscardRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  discardButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },
  discardButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#8B4513',
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  processingContainer: {
    alignItems: 'center',
  },
  processingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  transcriptionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  transcriptionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B4513',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  transcriptionText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  followUpCard: {
    backgroundColor: 'rgba(139, 69, 19, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#8B4513',
  },
  followUpLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B4513',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  followUpText: {
    fontSize: 18,
    color: '#333',
    lineHeight: 26,
    fontStyle: 'italic',
  },
  answerButton: {
    marginTop: 16,
    backgroundColor: '#8B4513',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  answerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  nextButton: {
    backgroundColor: '#8B4513',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 16,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
