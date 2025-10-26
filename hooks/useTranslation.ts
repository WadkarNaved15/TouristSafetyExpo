// hooks/useTranslation.ts
import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { lingoService } from '../lib/lingoService';

export function useTranslation() {
  const { currentLanguage } = useLanguage();
  const [translations, setTranslations] = useState<Map<string, string>>(new Map());

  const translate = async (text: string): Promise<string> => {
    if (currentLanguage.code === 'en') {
      return text;
    }

    // Check if already translated
    const cachedTranslation = translations.get(text);
    if (cachedTranslation) {
      return cachedTranslation;
    }

    try {
      const translated = await lingoService.translate(text, currentLanguage.code, 'en');
      setTranslations(prev => new Map(prev).set(text, translated));
      return translated;
    } catch (error) {
      console.error('Translation error:', error);
      return text;
    }
  };

  const t = (text: string): string => {
    if (currentLanguage.code === 'en') {
      return text;
    }
    return translations.get(text) || text;
  };

  return { translate, t, currentLanguage };
}