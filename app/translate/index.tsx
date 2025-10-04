import React, { useState, useEffect, useRef } from 'react';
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
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { api } from '../../lib/api';

const { width, height } = Dimensions.get('window');

export default function TranslationScreen() {
  const [currentState, setCurrentState] = useState('idle');
  const [fromLanguage, setFromLanguage] = useState('en');
  const [toLanguage, setToLanguage] = useState('hi');
  const [isFromOpen, setIsFromOpen] = useState(false);
  const [isToOpen, setIsToOpen] = useState(false);
  const [recording, setRecording] = useState(null);
  const [result, setResult] = useState(null);

  // Animation values
  const outerRingRotation = useRef(new Animated.Value(0)).current;
  const middleRingRotation = useRef(new Animated.Value(0)).current;
  const innerRingRotation = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const particle1 = useRef(new Animated.Value(0)).current;
  const particle2 = useRef(new Animated.Value(0)).current;
  const particle3 = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    // Start animations based on state
    if (currentState === 'listening') {
      startListeningAnimations();
    } else if (currentState === 'translating') {
      startTranslatingAnimations();
    } else {
      stopAnimations();
    }
  }, [currentState]);

  const startListeningAnimations = () => {
    // Outer ring rotation (slow)
    Animated.loop(
      Animated.timing(outerRingRotation, {
        toValue: 1,
        duration: 15000,
        useNativeDriver: true,
      })
    ).start();

    // Middle ring rotation (reverse, slower)
    Animated.loop(
      Animated.timing(middleRingRotation, {
        toValue: -1,
        duration: 20000,
        useNativeDriver: true,
      })
    ).start();

    // Inner ring rotation
    Animated.loop(
      Animated.timing(innerRingRotation, {
        toValue: 1,
        duration: 10000,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Particle animations
    startParticleAnimations();
  };

  const startTranslatingAnimations = () => {
    // Faster rotations for translating
    Animated.loop(
      Animated.timing(outerRingRotation, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(middleRingRotation, {
        toValue: -1,
        duration: 12000,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(innerRingRotation, {
        toValue: 1,
        duration: 6000,
        useNativeDriver: true,
      })
    ).start();

    startParticleAnimations();
  };

  const startParticleAnimations = () => {
    [particle1, particle2, particle3].forEach((particle, index) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(particle, {
            toValue: 1,
            duration: 2000 + index * 500,
            useNativeDriver: true,
          }),
          Animated.timing(particle, {
            toValue: 0,
            duration: 2000 + index * 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });
  };

  const stopAnimations = () => {
    outerRingRotation.stopAnimation();
    middleRingRotation.stopAnimation();
    innerRingRotation.stopAnimation();
    pulseAnim.stopAnimation();
    particle1.stopAnimation();
    particle2.stopAnimation();
    particle3.stopAnimation();
    
    outerRingRotation.setValue(0);
    middleRingRotation.setValue(0);
    innerRingRotation.setValue(0);
    pulseAnim.setValue(1);
  };

  const getLanguageName = (code: string) =>
    languages.find((lang) => lang.code === code)?.name || 'Unknown';
  const getLanguageFlag = (code: string) =>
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

      const res = await api.post('/translation', formData, {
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

  const playBase64Audio = async (base64Data: string) => {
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

  const getStatusStyle = () => {
    switch (currentState) {
      case 'listening':
        return styles.statusListening;
      case 'translating':
        return styles.statusTranslating;
      case 'completed':
        return styles.statusCompleted;
      default:
        return styles.statusIdle;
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

  const outerRingSpin = outerRingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const middleRingSpin = middleRingRotation.interpolate({
    inputRange: [-1, 0],
    outputRange: ['-360deg', '0deg'],
  });

  const innerRingSpin = innerRingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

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

        {/* <Feather name="arrow-right" size={20} color="rgba(255,255,255,0.6)" /> */}
        <Icon name="arrow-left-right" size={20} color="rgba(255,255,255,0.6)" />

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
      <View style={[styles.statusBadge, getStatusStyle()]}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>

      {/* Animation Container */}
      <View style={styles.animationContainer}>
        {/* Outer Ring with Rotation */}
        <Animated.View
          style={[
            styles.outerRing,
            { transform: [{ rotate: outerRingSpin }] },
          ]}
        >
          <View style={[styles.ringDot, styles.ringDotTop]} />
          <View style={[styles.ringDot, styles.ringDotBottom]} />
        </Animated.View>

        {/* Middle Ring with Reverse Rotation */}
        <Animated.View
          style={[
            styles.middleRing,
            { transform: [{ rotate: middleRingSpin }] },
          ]}
        >
          <View style={[styles.ringDot, styles.ringDotRight, { backgroundColor: '#60a5fa' }]} />
          <View style={[styles.ringDot, styles.ringDotLeft, { backgroundColor: '#a78bfa' }]} />
        </Animated.View>

        {/* Inner Ring with Rotation */}
        <Animated.View
          style={[
            styles.innerRing,
            { transform: [{ rotate: innerRingSpin }] },
          ]}
        >
          <View style={[styles.ringDot, styles.ringDotTopRight, { backgroundColor: '#67e8f9', width: 6, height: 6 }]} />
          <View style={[styles.ringDot, styles.ringDotBottomLeft, { backgroundColor: '#f9a8d4', width: 6, height: 6 }]} />
        </Animated.View>

        {/* Main Orb with Pulse */}
        <Animated.View
          style={[
            styles.orb,
            getOrbStyle(),
            { transform: [{ scale: currentState === 'listening' ? pulseAnim : 1 }] },
          ]}
        >
          <View style={styles.orbInner} />
          <View style={styles.orbCore} />
          
          {/* Pulse Waves for Listening */}
          {currentState === 'listening' && (
            <>
              <Animated.View style={[styles.pulseWave, { opacity: pulseAnim.interpolate({ inputRange: [1, 1.15], outputRange: [0.6, 0] }) }]} />
              <Animated.View style={[styles.pulseWave, styles.pulseWave2, { opacity: pulseAnim.interpolate({ inputRange: [1, 1.15], outputRange: [0.4, 0] }) }]} />
            </>
          )}
        </Animated.View>

        {/* Floating Particles */}
        {[particle1, particle2, particle3].map((particle, i) => (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              {
                top: `${30 + Math.sin(i * 60 * Math.PI / 180) * 80}%`,
                left: `${50 + Math.cos(i * 60 * Math.PI / 180) * 100}%`,
                opacity: particle,
                transform: [
                  {
                    translateY: particle.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -20],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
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
        <Text style={[
          styles.controlText,
          currentState === 'listening' && styles.controlTextListening
        ]}>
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
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 40,
  },
  statusIdle: {
    backgroundColor: 'rgba(34,211,238,0.2)',
    borderColor: '#22d3ee',
  },
  statusListening: {
    backgroundColor: 'rgba(52,211,153,0.2)',
    borderColor: '#34d399',
  },
  statusTranslating: {
    backgroundColor: 'rgba(251,146,60,0.2)',
    borderColor: '#fb923c',
  },
  statusCompleted: {
    backgroundColor: 'rgba(16,185,129,0.2)',
    borderColor: '#10b981',
  },
  statusText: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  animationContainer: {
    width: 320,
    height: 320,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  outerRing: {
    position: 'absolute',
    width: 280,
    height: 240,
    borderRadius: 140,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  middleRing: {
    position: 'absolute',
    width: 220,
    height: 190,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  innerRing: {
    position: 'absolute',
    width: 160,
    height: 140,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ringDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22d3ee',
    shadowColor: '#22d3ee',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  ringDotTop: {
    top: -4,
    left: '50%',
    marginLeft: -4,
  },
  ringDotBottom: {
    bottom: -4,
    left: '50%',
    marginLeft: -4,
    backgroundColor: '#a78bfa',
    shadowColor: '#a78bfa',
  },
  ringDotRight: {
    top: '25%',
    right: -4,
    width: 6,
    height: 6,
  },
  ringDotLeft: {
    bottom: '25%',
    left: -4,
    width: 6,
    height: 6,
  },
  ringDotTopRight: {
    top: 0,
    right: '25%',
  },
  ringDotBottomLeft: {
    bottom: 0,
    left: '25%',
  },
  orb: {
    width: 120,
    height: 100,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  orbIdle: {
    backgroundColor: '#22d3ee',
    shadowColor: '#22d3ee',
  },
  orbListening: {
    backgroundColor: '#34d399',
    shadowColor: '#34d399',
  },
  orbTranslating: {
    backgroundColor: '#fb923c',
    shadowColor: '#fb923c',
  },
  orbCompleted: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
  },
  orbInner: {
    position: 'absolute',
    width: 90,
    height: 75,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  orbCore: {
    width: 60,
    height: 50,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  pulseWave: {
    position: 'absolute',
    width: 120,
    height: 100,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#34d399',
  },
  pulseWave2: {
    width: 140,
    height: 120,
    borderRadius: 70,
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#22d3ee',
    shadowColor: '#22d3ee',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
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
  controlTextListening: {
    color: '#f87171',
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