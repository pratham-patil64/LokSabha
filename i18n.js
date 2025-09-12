import * as Localization from 'expo-localization';
import { I18n } from 'i18n-js';

// Import all translation files
import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';

// Set up the i18n instance
const i18n = new I18n({
  en,
  hi,
  mr,
});

// --- MODIFICATION START ---
// Get the device's locale. It can sometimes be undefined on startup or during reloads.
const deviceLocale = Localization.locale;

// Set the locale, falling back to English ('en') if the device locale is not a valid string.
// This prevents the "got undefined" error.
i18n.locale = (typeof deviceLocale === 'string' && deviceLocale) ? deviceLocale : 'en';
// --- MODIFICATION END ---


// When a value is missing from a language it'll fallback to another language with the key present.
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

export default i18n;