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
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcription, setTranscription] = useState('');
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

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
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (error) {
      Alert.alert('Error', 'Could not start recording');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;

    try {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      setIsProcessing(true);

      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (uri) {
        // Read the file and convert to base64
        const base64Audio = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        // Send to backend for transcription
        const transcribeResult = await api.transcribe(base64Audio);

        if (transcribeResult.data?.text) {
          setTranscription(transcribeResult.data.text);

          // Save the recording
          await api.createRecording({
            weekId,
            promptIndex: currentPromptIndex,
            promptText: prompts[currentPromptIndex],
            transcription: transcribeResult.data.text,
            duration: recordingTime,
          });

          // Generate follow-up question
          const followUpResult = await api.generateFollowUp(
            prompts[currentPromptIndex],
            transcribeResult.data.text,
            weekTheme
          );

          if (followUpResult.data?.question) {
            setFollowUpQuestion(followUpResult.data.question);
          }
        } else {
          Alert.alert('Transcription', transcribeResult.data?.error || 'Could not transcribe audio');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Could not process recording');
    } finally {
      setIsProcessing(false);
    }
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
        ) : (
          <>
            <TouchableOpacity
              style={[styles.recordButton, isRecording && styles.recordButtonActive]}
              onPress={isRecording ? stopRecording : startRecording}
            >
              <View style={[styles.recordButtonInner, isRecording && styles.recordButtonInnerActive]} />
            </TouchableOpacity>
            <Text style={styles.recordingTime}>
              {isRecording ? formatTime(recordingTime) : 'Tap to record'}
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
