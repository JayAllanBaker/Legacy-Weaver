import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Audio } from 'expo-av';
import { RootStackParamList } from '../../App';
import { api } from '../api/client';

type Props = NativeStackScreenProps<RootStackParamList, 'Entries'>;

interface Entry {
  id: number;
  weekId: number;
  promptIndex: number;
  promptText: string;
  title: string | null;
  tags: string[] | null;
  audioUrl: string | null;
  rawTranscription: string | null;
  editedTranscription: string | null;
  duration: number | null;
  createdAt: string;
}

export default function EntriesScreen({ navigation }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'edited' | 'raw'>('edited');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTranscription, setEditTranscription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    loadEntries();
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  const loadEntries = async () => {
    const result = await api.getEntries();
    if (result.data) {
      setEntries(result.data);
    }
    setIsLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEntries();
    setRefreshing(false);
  };

  const filtered = entries
    .filter((e) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        e.title?.toLowerCase().includes(q) ||
        e.promptText?.toLowerCase().includes(q) ||
        e.rawTranscription?.toLowerCase().includes(q) ||
        e.editedTranscription?.toLowerCase().includes(q) ||
        e.tags?.some((t) => t.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getTranscript = (entry: Entry) => {
    if (viewMode === 'raw') return entry.rawTranscription || '(No raw transcript)';
    return entry.editedTranscription || entry.rawTranscription || '(No transcript)';
  };

  const startEditing = (entry: Entry) => {
    setEditingId(entry.id);
    setEditTitle(entry.title || '');
    setEditTranscription(entry.editedTranscription || entry.rawTranscription || '');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle('');
    setEditTranscription('');
  };

  const saveEntry = async (id: number) => {
    setIsSaving(true);
    const result = await api.updateEntry(id, {
      title: editTitle.trim() || null,
      editedTranscription: editTranscription.trim() || null,
    });
    if (result.data) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === id
            ? { ...e, title: editTitle.trim() || null, editedTranscription: editTranscription.trim() || null }
            : e
        )
      );
      cancelEditing();
    } else {
      Alert.alert('Error', 'Failed to save changes.');
    }
    setIsSaving(false);
  };

  const togglePlayback = async (entry: Entry) => {
    if (!entry.audioUrl) return;

    if (playingId === entry.id) {
      await soundRef.current?.stopAsync();
      await soundRef.current?.unloadAsync();
      soundRef.current = null;
      setPlayingId(null);
      return;
    }

    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
    }

    try {
      const baseUrl = api.getBaseUrl();
      const token = await api.getToken();
      const fullUri = entry.audioUrl.startsWith('http') ? entry.audioUrl : `${baseUrl}${entry.audioUrl}`;
      const { sound } = await Audio.Sound.createAsync({
        uri: fullUri,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      soundRef.current = sound;
      setPlayingId(entry.id);
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((status) => {
        if ('didJustFinish' in status && status.didJustFinish) {
          setPlayingId(null);
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
    } catch {
      Alert.alert('Error', 'Could not play audio.');
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#8B4513" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#8B4513" />}
    >
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search transcripts, titles..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'edited' && styles.toggleActive]}
          onPress={() => setViewMode('edited')}
        >
          <Text style={[styles.toggleText, viewMode === 'edited' && styles.toggleTextActive]}>Edited</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'raw' && styles.toggleActive]}
          onPress={() => setViewMode('raw')}
        >
          <Text style={[styles.toggleText, viewMode === 'raw' && styles.toggleTextActive]}>Raw</Text>
        </TouchableOpacity>
      </View>

      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>
            {entries.length === 0 ? 'No recordings yet' : 'No results found'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {entries.length === 0 ? 'Start recording to see your entries here.' : 'Try a different search.'}
          </Text>
        </View>
      ) : (
        filtered.map((entry) => {
          const isEditing = editingId === entry.id;
          const isPlaying = playingId === entry.id;

          return (
            <View key={entry.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  {isEditing ? (
                    <TextInput
                      style={styles.editTitleInput}
                      value={editTitle}
                      onChangeText={setEditTitle}
                      placeholder="Entry title"
                      placeholderTextColor="#999"
                    />
                  ) : (
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {entry.title || entry.promptText}
                    </Text>
                  )}
                  <Text style={styles.cardMeta}>
                    Week {entry.weekId} · {formatDate(entry.createdAt)}
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  {entry.audioUrl && (
                    <TouchableOpacity style={styles.iconBtn} onPress={() => togglePlayback(entry)}>
                      <Text style={[styles.iconText, isPlaying && { color: '#6B8E63' }]}>
                        {isPlaying ? '⏸' : '▶'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {isEditing ? (
                    <>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => saveEntry(entry.id)}
                        disabled={isSaving}
                      >
                        <Text style={[styles.iconText, { color: '#6B8E63' }]}>
                          {isSaving ? '...' : '✓'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.iconBtn} onPress={cancelEditing}>
                        <Text style={styles.iconText}>✕</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity style={styles.iconBtn} onPress={() => startEditing(entry)}>
                      <Text style={styles.iconText}>✎</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {entry.tags && entry.tags.length > 0 && !isEditing && (
                <View style={styles.tagsRow}>
                  {entry.tags.map((tag) => (
                    <View key={tag} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}

              {isEditing ? (
                <TextInput
                  style={styles.editTranscriptInput}
                  value={editTranscription}
                  onChangeText={setEditTranscription}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                />
              ) : (
                <Text style={styles.transcript} numberOfLines={4}>
                  {getTranscript(entry)}
                </Text>
              )}
            </View>
          );
        })
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAF8F5' },
  searchBar: { paddingHorizontal: 16, paddingTop: 12 },
  searchInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    color: '#333',
  },
  toggleRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  toggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleActive: { backgroundColor: '#8B4513', borderColor: '#8B4513' },
  toggleText: { fontSize: 13, color: '#666' },
  toggleTextActive: { color: 'white', fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#999' },
  card: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 4 },
  cardMeta: { fontSize: 12, color: '#999' },
  cardActions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 8 },
  iconText: { fontSize: 18, color: '#8B4513' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  tag: { backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagText: { fontSize: 12, color: '#666' },
  transcript: { fontSize: 14, color: '#555', lineHeight: 20 },
  editTitleInput: {
    fontSize: 16,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#D4A574',
    paddingBottom: 4,
    marginBottom: 4,
    color: '#333',
  },
  editTranscriptInput: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    borderWidth: 1,
    borderColor: '#D4A574',
    borderRadius: 8,
    padding: 12,
    minHeight: 120,
    backgroundColor: '#FEFCF9',
  },
});
