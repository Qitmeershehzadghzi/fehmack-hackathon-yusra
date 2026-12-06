import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const DICT = {
  en: {
    overview: 'Overview',
    bookService: 'Book Service',
    myBookings: 'My Bookings',
    wallet: 'Sahulat Wallet',
    notifications: 'Notifications',
    assistant: 'Sahulat Assistant',
    publicTracker: 'Public Tracker',
    profile: 'Profile',
    jobQueue: 'Job Queue',
    verification: 'Verification & Docs',
    availability: 'Availability',
    adminAnalytics: 'Admin Analytics',
    allBookings: 'All Bookings',
    providerApprovals: 'Provider Approvals',
    users: 'Users',
    requested: 'Requested',
    accepted: 'Accepted',
    on_the_way: 'On the way',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
  },
  ur: {
    overview: 'جائزہ',
    bookService: 'سروس بک کریں',
    myBookings: 'میری بکنگز',
    wallet: 'سہولت والٹ',
    notifications: 'اطلاعات',
    assistant: 'سہولت اسسٹنٹ',
    publicTracker: 'پبلک ٹریکر',
    profile: 'پروفائل',
    jobQueue: 'جاب کیو',
    verification: 'تصدیق اور دستاویزات',
    availability: 'دستیابی',
    adminAnalytics: 'ایڈمن اینالیٹکس',
    allBookings: 'تمام بکنگز',
    providerApprovals: 'پرووائڈر منظوری',
    users: 'صارفین',
    requested: 'درخواست شدہ',
    accepted: 'منظور شدہ',
    on_the_way: 'راستے میں',
    in_progress: 'جاری ہے',
    completed: 'مکمل',
    cancelled: 'منسوخ',
  },
};

const LanguageContext = createContext(null);

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('sahulat_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('sahulat_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const t = useCallback(
    (key, fallback) => DICT[lang]?.[key] || DICT.en[key] || fallback || key,
    [lang]
  );

  const value = useMemo(
    () => ({ lang, isRtl: lang === 'ur', toggleLang, t }),
    [lang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
