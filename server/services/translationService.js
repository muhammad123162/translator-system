const { translate } = require('@vitalets/google-translate-api');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { SUPPORTED_LANGUAGES } = require('../config/constants');

// Small phrase list used only when USE_MOCK_TRANSLATION=true.
const MOCK_PHRASES = {
  hello: { ha: 'Sannu', ig: 'Ndewo', yo: 'Bawo' },
  'thank you': { ha: 'Na gode', ig: 'Daalụ', yo: 'E se' },
  'good morning': { ha: 'Barka da safiya', ig: 'Ụtụtụ ọma', yo: 'E kaaro' },
};

function translateTextMock(text, target, source) {
  const entry = MOCK_PHRASES[text.trim().toLowerCase()];
  return {
    translatedText: entry && entry[target]
      ? entry[target]
      : `[MOCK ${target.toUpperCase()} TRANSLATION] ${text}`,
    detectedSourceLanguage: source === 'auto' ? 'en' : source,
  };
}

async function translateText(text, targetLanguageCode, sourceLanguageCode) {
  if (config.google.useMockTranslation) {
    return translateTextMock(text, targetLanguageCode, sourceLanguageCode);
  }

  const from = sourceLanguageCode && sourceLanguageCode !== 'auto' ? sourceLanguageCode : 'auto';

  try {
    const res = await translate(text, { from, to: targetLanguageCode });
    return {
      translatedText: res.text,
      detectedSourceLanguage: (res.raw && res.raw.src) || (from !== 'auto' ? from : null),
    };
  } catch (err) {
    logger.error('Translation library error:', err.message);
    if (err.statusCode === 429) {
      throw new AppError('Translation service is busy. Please try again shortly.', 503);
    }
    throw new AppError('Translation failed. Please try again.', 502);
  }
}

async function detectLanguage(text) {
  if (config.google.useMockTranslation) {
    return { languageCode: 'en', confidence: 0.99 };
  }
  try {
    const res = await translate(text, { to: 'en' });
    return { languageCode: (res.raw && res.raw.src) || null, confidence: null };
  } catch (err) {
    logger.error('Language detection error:', err.message);
    throw new AppError('Language detection failed. Please try again.', 502);
  }
}

async function listSupportedLanguages() {
  return SUPPORTED_LANGUAGES.map((l) => ({ languageCode: l.code, displayName: l.name }));
}

module.exports = { translateText, detectLanguage, listSupportedLanguages };