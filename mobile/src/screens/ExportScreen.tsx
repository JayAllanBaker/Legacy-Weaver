import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Share,
  Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'Export'>;

interface ExportOption {
  id: string;
  label: string;
  description: string;
  emoji: string;
  endpoint: string;
  fileName: string;
}

const exportOptions: ExportOption[] = [
  {
    id: 'txt-edited',
    label: 'Plain Text (Edited)',
    description: 'Your edited transcripts as a text file.',
    emoji: '📄',
    endpoint: '/api/export/txt?view=edited',
    fileName: 'Legacy_edited.txt',
  },
  {
    id: 'txt-raw',
    label: 'Plain Text (Raw)',
    description: 'Original unedited transcripts.',
    emoji: '📄',
    endpoint: '/api/export/txt?view=raw',
    fileName: 'Legacy_raw.txt',
  },
  {
    id: 'markdown-edited',
    label: 'Markdown (Edited)',
    description: 'Formatted edited transcripts.',
    emoji: '📝',
    endpoint: '/api/export/markdown?view=edited',
    fileName: 'Legacy_edited.md',
  },
  {
    id: 'markdown-raw',
    label: 'Markdown (Raw)',
    description: 'Original unedited transcripts in Markdown.',
    emoji: '📝',
    endpoint: '/api/export/markdown?view=raw',
    fileName: 'Legacy_raw.md',
  },
  {
    id: 'json',
    label: 'JSON Data',
    description: 'Complete structured data export.',
    emoji: '🗃',
    endpoint: '/api/export/json',
    fileName: 'Legacy_export.json',
  },
  {
    id: 'zip',
    label: 'Full Archive (ZIP)',
    description: 'Audio files + transcripts bundled together.',
    emoji: '📦',
    endpoint: '/api/export/zip',
    fileName: 'Legacy_archive.zip',
  },
];

export default function ExportScreen({ navigation }: Props) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleExport = async (option: ExportOption) => {
    setDownloading(option.id);

    try {
      const baseUrl = api.getBaseUrl();
      const token = await api.getToken();

      const localPath = `${FileSystem.documentDirectory}${option.fileName}`;

      const downloadResult = await FileSystem.downloadAsync(
        `${baseUrl}${option.endpoint}`,
        localPath,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (downloadResult.status !== 200) {
        Alert.alert('Export Failed', 'Could not download the file.');
        setDownloading(null);
        return;
      }

      if (Platform.OS === 'ios') {
        await Share.share({
          url: downloadResult.uri,
          title: option.label,
        });
      } else {
        Alert.alert('Downloaded', `File saved to ${option.fileName}`);
      }
    } catch (error) {
      Alert.alert('Export Failed', 'An error occurred during export.');
    }

    setDownloading(null);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Export & Backup</Text>
        <Text style={styles.subtitle}>
          Download your recordings and transcripts. Your data always belongs to you.
        </Text>
      </View>

      {exportOptions.map((option) => {
        const isDownloading = downloading === option.id;

        return (
          <TouchableOpacity
            key={option.id}
            style={styles.card}
            onPress={() => handleExport(option)}
            disabled={isDownloading}
            activeOpacity={0.7}
          >
            <View style={styles.cardLeft}>
              <Text style={styles.emoji}>{option.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardLabel}>{option.label}</Text>
                <Text style={styles.cardDesc}>{option.description}</Text>
              </View>
            </View>
            {isDownloading ? (
              <ActivityIndicator size="small" color="#8B4513" />
            ) : (
              <Text style={styles.downloadIcon}>↓</Text>
            )}
          </TouchableOpacity>
        );
      })}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  header: { padding: 20, paddingTop: 16 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#999', lineHeight: 20 },
  card: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  emoji: { fontSize: 28 },
  cardLabel: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 2 },
  cardDesc: { fontSize: 12, color: '#999' },
  downloadIcon: { fontSize: 22, color: '#8B4513', fontWeight: 'bold' },
});
