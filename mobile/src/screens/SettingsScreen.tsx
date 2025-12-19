import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo'] },
  { id: 'azure', name: 'Azure OpenAI', models: ['gpt-4o', 'gpt-4', 'gpt-35-turbo'] },
  { id: 'anthropic', name: 'Anthropic', models: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'] },
  { id: 'custom', name: 'Custom / Local', models: [] },
];

export default function SettingsScreen({ navigation }: Props) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState({
    provider: 'openai',
    model: 'gpt-4o',
    apiKey: '',
    customEndpoint: '',
    autoTranscribe: true,
    aiInterviewer: true,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await api.getLLMSettings();
      if (result.data) {
        setSettings({
          provider: result.data.provider || 'openai',
          model: result.data.model || 'gpt-4o',
          apiKey: result.data.apiKey || '',
          customEndpoint: result.data.customEndpoint || '',
          autoTranscribe: result.data.autoTranscribe ?? true,
          aiInterviewer: result.data.aiInterviewer ?? true,
        });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await api.saveLLMSettings(settings);
      if (result.error) {
        Alert.alert('Error', result.error);
      } else {
        Alert.alert('Success', 'Settings saved successfully');
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedProvider = PROVIDERS.find((p) => p.id === settings.provider);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B4513" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>AI Provider</Text>
        <Text style={styles.sectionDescription}>
          Choose your AI provider for transcription and follow-up questions.
        </Text>

        <View style={styles.providerList}>
          {PROVIDERS.map((provider) => (
            <TouchableOpacity
              key={provider.id}
              style={[
                styles.providerOption,
                settings.provider === provider.id && styles.providerOptionSelected,
              ]}
              onPress={() => setSettings({ 
                ...settings, 
                provider: provider.id,
                model: provider.models[0] || '',
              })}
            >
              <Text
                style={[
                  styles.providerName,
                  settings.provider === provider.id && styles.providerNameSelected,
                ]}
              >
                {provider.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {selectedProvider && selectedProvider.models.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Model</Text>
          <View style={styles.modelList}>
            {selectedProvider.models.map((model) => (
              <TouchableOpacity
                key={model}
                style={[
                  styles.modelOption,
                  settings.model === model && styles.modelOptionSelected,
                ]}
                onPress={() => setSettings({ ...settings, model })}
              >
                <Text
                  style={[
                    styles.modelName,
                    settings.model === model && styles.modelNameSelected,
                  ]}
                >
                  {model}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>API Key</Text>
        <Text style={styles.sectionDescription}>
          Enter your API key for the selected provider.
        </Text>
        <TextInput
          style={styles.input}
          value={settings.apiKey}
          onChangeText={(v) => setSettings({ ...settings, apiKey: v })}
          placeholder="sk-..."
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {settings.provider === 'custom' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Custom Endpoint</Text>
          <Text style={styles.sectionDescription}>
            Enter your local or custom API endpoint URL.
          </Text>
          <TextInput
            style={styles.input}
            value={settings.customEndpoint}
            onChangeText={(v) => setSettings({ ...settings, customEndpoint: v })}
            placeholder="http://localhost:11434/v1/chat/completions"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>

        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={styles.toggleLabel}>Auto-Transcribe</Text>
            <Text style={styles.toggleDescription}>
              Automatically transcribe your recordings
            </Text>
          </View>
          <Switch
            value={settings.autoTranscribe}
            onValueChange={(v) => setSettings({ ...settings, autoTranscribe: v })}
            trackColor={{ true: '#8B4513' }}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={styles.toggleLabel}>AI Interviewer</Text>
            <Text style={styles.toggleDescription}>
              Generate personalized follow-up questions
            </Text>
          </View>
          <Switch
            value={settings.aiInterviewer}
            onValueChange={(v) => setSettings({ ...settings, aiInterviewer: v })}
            trackColor={{ true: '#8B4513' }}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Save Settings</Text>
        )}
      </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  providerList: {
    flexDirection: 'row',
    gap: 8,
  },
  providerOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  providerOptionSelected: {
    borderColor: '#8B4513',
    backgroundColor: 'rgba(139, 69, 19, 0.05)',
  },
  providerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  providerNameSelected: {
    color: '#8B4513',
  },
  modelList: {
    gap: 8,
  },
  modelOption: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
  },
  modelOptionSelected: {
    borderColor: '#8B4513',
    backgroundColor: 'rgba(139, 69, 19, 0.05)',
  },
  modelName: {
    fontSize: 14,
    color: '#666',
  },
  modelNameSelected: {
    color: '#8B4513',
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  toggleInfo: {
    flex: 1,
    marginRight: 16,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  toggleDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  saveButton: {
    backgroundColor: '#8B4513',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
