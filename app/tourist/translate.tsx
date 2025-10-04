import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  Alert,
  Dimensions,
  Modal,
} from 'react-native';
import { Audio } from 'expo-av';
import axios from 'axios';
import { Feather } from '@expo/vector-icons';
import { api } from '../../lib/api';

const { width, height } = Dimensions.get('window');


// Translation Interface Component
export default function TranslateScreen() {
  const [currentState, setCurrentState] = useState('idle');
  const [fromLanguage, setFromLanguage] = useState('en');
  const [toLanguage, setToLanguage] = useState('hi');
  const [isFromOpen, setIsFromOpen] = useState(false);
  const [isToOpen, setIsToOpen] = useState(false);
  const [recording, setRecording] = useState(null);
  const [result, setResult] = useState(null);


  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'it', name: 'Italian', flag: '🇮🇹' },
    { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ko', name: 'Korean', flag: '🇰🇷' },
    { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
    { code: 'ur', name: 'Urdu', flag: '🇵🇰' },
    { code: 'ru', name: 'Russian', flag: '🇷🇺' },
    { code: 'bn', name: 'Bengali', flag: '🇧🇩' },
    { code: 'ta', name: 'Tamil', flag: '🇮🇳' },
    { code: 'te', name: 'Telugu', flag: '🇮🇳' },
  ];

  const getLanguageName = (code:String) =>
    languages.find((lang) => lang.code === code)?.name || 'Unknown';
  const getLanguageFlag = (code:String) =>
    languages.find((lang) => lang.code === code)?.flag || '🌐';

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setCurrentState('listening');
    } catch (err) {
      Alert.alert('Error', 'Failed to start recording');
      console.error(err);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    setCurrentState('translating');
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();

    try {
      const formData = new FormData();
      formData.append('audio', {
        uri,
        type: 'audio/m4a',
        name: 'input.m4a',
      });
      formData.append('from', fromLanguage);
      formData.append('to', toLanguage);

      const res = await api.post('/translate', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = res.data;

      if (data.error) {
        Alert.alert(
          'Error',
          data.error + (data.detectedLang ? ` (Detected: ${data.detectedLang})` : '')
        );
        setCurrentState('idle');
        return;
      }

      setResult(data);
      setCurrentState('completed');

      if (data.translatedAudio) {
        playBase64Audio(data.translatedAudio);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Translation failed. Please try again.');
      setCurrentState('idle');
    }

    setRecording(null);
  };

  const playBase64Audio = async (base64Data) => {
    try {
      const { sound } = await Audio.Sound.createAsync({
        uri: `data:audio/mp3;base64,${base64Data}`,
      });
      await sound.playAsync();
    } catch (err) {
      console.error('Error playing audio:', err);
    }
  };

  const getStatusText = () => {
    switch (currentState) {
      case 'listening':
        return 'LISTENING...';
      case 'translating':
        return 'TRANSLATING...';
      case 'completed':
        return 'TRANSLATION COMPLETE';
      default:
        return 'AI TRANSLATION READY';
    }
  };

  const getOrbStyle = () => {
    switch (currentState) {
      case 'listening':
        return styles.orbListening;
      case 'translating':
        return styles.orbTranslating;
      case 'completed':
        return styles.orbCompleted;
      default:
        return styles.orbIdle;
    }
  };

  const LanguagePicker = ({ isOpen, onClose, onSelect, selected }) => (
    <Modal visible={isOpen} transparent animationType="fade">
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalContent}>
          <ScrollView>
            {languages.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.languageItem,
                  selected === lang.code && styles.languageItemSelected,
                ]}
                onPress={() => {
                  onSelect(lang.code);
                  onClose();
                }}
              >
                <Text style={styles.languageFlag}>{lang.flag}</Text>
                <Text style={styles.languageName}>{lang.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Language Selection */}
      <View style={styles.languageSelector}>
        <TouchableOpacity
          style={styles.languageButton}
          onPress={() => setIsFromOpen(true)}
        >
          <Text style={styles.languageFlag}>{getLanguageFlag(fromLanguage)}</Text>
          <Text style={styles.languageText}>{getLanguageName(fromLanguage)}</Text>
          <Feather name="chevron-down" size={16} color="#fff" />
        </TouchableOpacity>

        <Feather name="arrow-right" size={20} color="rgba(255,255,255,0.6)" />

        <TouchableOpacity
          style={styles.languageButton}
          onPress={() => setIsToOpen(true)}
        >
          <Text style={styles.languageFlag}>{getLanguageFlag(toLanguage)}</Text>
          <Text style={styles.languageText}>{getLanguageName(toLanguage)}</Text>
          <Feather name="chevron-down" size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Status Badge */}
      <View style={styles.statusBadge}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>

      {/* Animation Container */}
      <View style={styles.animationContainer}>
        <View style={styles.outerRing} />
        <View style={styles.middleRing} />
        <View style={styles.innerRing} />
        <View style={[styles.orb, getOrbStyle()]}>
          <View style={styles.orbInner} />
          <View style={styles.orbCore} />
        </View>
      </View>

      {/* Control Button */}
      <View style={styles.controlContainer}>
        <TouchableOpacity
          style={[
            styles.controlButton,
            currentState === 'listening' && styles.controlButtonListening,
          ]}
          onPress={currentState === 'listening' ? stopRecording : startRecording}
        >
          <Feather
            name={currentState === 'listening' ? 'square' : 'mic'}
            size={24}
            color={currentState === 'listening' ? '#f87171' : '#22d3ee'}
          />
        </TouchableOpacity>
        <Text style={styles.controlText}>
          {currentState === 'listening' ? 'Listening...' : 'Press to Start'}
        </Text>
      </View>

      {/* Results */}
      {result && (
        <View style={styles.resultsContainer}>
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>Original</Text>
            <Text style={styles.resultText}>{result.transcription}</Text>
          </View>
          <View style={styles.resultBox}>
            <Text style={[styles.resultTitle, { color: '#6ee7b7' }]}>Translated</Text>
            <Text style={styles.resultText}>{result.translatedText}</Text>
          </View>
        </View>
      )}

      <LanguagePicker
        isOpen={isFromOpen}
        onClose={() => setIsFromOpen(false)}
        onSelect={setFromLanguage}
        selected={fromLanguage}
      />
      <LanguagePicker
        isOpen={isToOpen}
        onClose={() => setIsToOpen(false)}
        onSelect={setToLanguage}
        selected={toLanguage}
      />
    </ScrollView>
  );
}





const styles = StyleSheet.create({
  // Home Screen Styles
  homeContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  homeContent: {
    alignItems: 'center',
    padding: 20,
  },
  heroOrb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#22d3ee',
    marginBottom: 30,
    shadowColor: '#22d3ee',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
  },
  homeTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  homeSubtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginBottom: 40,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22d3ee',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
    gap: 10,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },

  // Translation Screen Styles
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  contentContainer: {
    padding: 20,
    alignItems: 'center',
  },
  languageSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginTop: 40,
    marginBottom: 30,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    gap: 8,
  },
  languageFlag: {
    fontSize: 20,
  },
  languageText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  statusBadge: {
    backgroundColor: 'rgba(34,211,238,0.2)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#22d3ee',
    marginBottom: 40,
  },
  statusText: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  animationContainer: {
    width: 250,
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  outerRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  middleRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  innerRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  orb: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbIdle: {
    backgroundColor: '#22d3ee',
  },
  orbListening: {
    backgroundColor: '#34d399',
  },
  orbTranslating: {
    backgroundColor: '#fb923c',
  },
  orbCompleted: {
    backgroundColor: '#10b981',
  },
  orbInner: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  orbCore: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  controlContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  controlButton: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  controlButtonListening: {
    backgroundColor: 'rgba(248,113,113,0.2)',
    borderColor: '#f87171',
  },
  controlText: {
    color: '#22d3ee',
    fontSize: 14,
    fontWeight: '600',
  },
  resultsContainer: {
    width: '100%',
    gap: 15,
  },
  resultBox: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  resultTitle: {
    color: '#22d3ee',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  resultText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.8,
    maxHeight: height * 0.6,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    gap: 12,
  },
  languageItemSelected: {
    backgroundColor: 'rgba(34,211,238,0.1)',
  },
  languageName: {
    color: '#fff',
    fontSize: 14,
  },
});