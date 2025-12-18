import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'> & {
  onComplete: () => void;
};

export default function ProfileSetupScreen({ navigation, onComplete }: Props) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    nickname: '',
    dateOfBirth: '',
    placeOfBirth: '',
    spouseName: '',
    writingGoal: '',
    focusTopics: '',
    tone: '',
  });

  const handleNext = async () => {
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    if (!profileData.firstName) {
      Alert.alert('Error', 'Please enter your first name');
      return;
    }

    setIsLoading(true);

    try {
      const result = await api.createProfile(profileData);

      if (result.error) {
        Alert.alert('Error', result.error);
      } else {
        onComplete();
        navigation.navigate('Dashboard');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (key: string, value: string) => {
    setProfileData({ ...profileData, [key]: value });
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Let's Start with You</Text>
      <Text style={styles.stepDescription}>
        Share some basic details about yourself.
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>First Name *</Text>
        <TextInput
          style={styles.input}
          value={profileData.firstName}
          onChangeText={(v) => updateField('firstName', v)}
          placeholder="Your first name"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Last Name</Text>
        <TextInput
          style={styles.input}
          value={profileData.lastName}
          onChangeText={(v) => updateField('lastName', v)}
          placeholder="Your last name"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Nickname</Text>
        <TextInput
          style={styles.input}
          value={profileData.nickname}
          onChangeText={(v) => updateField('nickname', v)}
          placeholder="e.g. Dad, Pop-pop, Bob"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Place of Birth</Text>
        <TextInput
          style={styles.input}
          value={profileData.placeOfBirth}
          onChangeText={(v) => updateField('placeOfBirth', v)}
          placeholder="City, State, Country"
        />
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Your Family</Text>
      <Text style={styles.stepDescription}>
        Adding family context helps our AI ask more personal questions.
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Spouse/Partner Name</Text>
        <TextInput
          style={styles.input}
          value={profileData.spouseName}
          onChangeText={(v) => updateField('spouseName', v)}
          placeholder="Their name"
        />
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Your Goals</Text>
      <Text style={styles.stepDescription}>
        What would you like to focus on in your legacy?
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Why are you writing this?</Text>
        {['To share family history', 'To pass down wisdom', 'To process my life', 'Just for fun'].map(
          (goal) => (
            <TouchableOpacity
              key={goal}
              style={[
                styles.optionButton,
                profileData.writingGoal === goal && styles.optionButtonSelected,
              ]}
              onPress={() => updateField('writingGoal', goal)}
            >
              <Text
                style={[
                  styles.optionText,
                  profileData.writingGoal === goal && styles.optionTextSelected,
                ]}
              >
                {goal}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Any specific topics to focus on?</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={profileData.focusTopics}
          onChangeText={(v) => updateField('focusTopics', v)}
          placeholder="e.g. My military service, growing up on a farm..."
          multiline
          numberOfLines={3}
        />
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.progressContainer}>
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i === step && styles.progressDotActive,
              i < step && styles.progressDotComplete,
            ]}
          />
        ))}
      </View>

      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}

      <View style={styles.buttonContainer}>
        {step > 1 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep(step - 1)}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.nextButton, isLoading && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextButtonText}>
              {step === 3 ? 'Finish Setup' : 'Continue'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  content: {
    padding: 24,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
  },
  progressDotActive: {
    width: 24,
    backgroundColor: '#8B4513',
  },
  progressDotComplete: {
    backgroundColor: '#8B4513',
    opacity: 0.5,
  },
  stepContainer: {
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
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  optionButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    marginBottom: 8,
  },
  optionButtonSelected: {
    borderColor: '#8B4513',
    backgroundColor: 'rgba(139, 69, 19, 0.05)',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  optionTextSelected: {
    color: '#8B4513',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  backButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
  },
  nextButton: {
    flex: 2,
    backgroundColor: '#8B4513',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
