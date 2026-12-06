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

const URDU_LABELS = {
  "Booking status steps": "بکنگ کے مراحل",
  "Read-only status history": "بکنگ کے مراحل کا ریکارڈ",
  "No status history recorded yet.": "ابھی کوئی مرحلہ درج نہیں ہوا۔",
  "Live connection active.": "براہِ راست رابطہ فعال ہے۔",
  "Live connection unavailable.": "براہِ راست رابطہ دستیاب نہیں۔",
  "Customer booking status is also checked automatically while the booking is active.": "بکنگ جاری رہنے تک اس کی حالت خودکار طور پر چیک ہوتی ہے۔",
  "Dashboard": "ڈیش بورڈ",
  "Overview": "جائزہ",
  "Browse Services": "خدمات دیکھیں",
  "Browse services": "خدمات دیکھیں",
  "My Bookings": "میری بکنگز",
  "My bookings": "میری بکنگز",
  "Sahulat Wallet": "سہولت والیٹ",
  "AI Assistant": "سہولت اسسٹنٹ",
  "Notifications": "اطلاعات",
  "Profile": "پروفائل",
  "Provider Hub": "خدمت فراہم کنندہ کا مرکز",
  "Job Queue": "کام کی فہرست",
  "Verification": "تصدیق",
  "Availability": "دستیابی",
  "Admin Analytics": "انتظامی تجزیہ",
  "All Bookings": "تمام بکنگز",
  "Provider Approvals": "فراہم کنندگان کی منظوری",
  "Users": "صارفین",
  "Home & Health Services": "گھریلو اور صحت کی خدمات",
  "Sahulat Wallet & Payments": "سہولت والیٹ اور ادائیگیاں",
  "Provider Verification": "فراہم کنندہ کی تصدیق",
  "Weekly Availability": "ہفتہ وار دستیابی",
  "Provider Verification Queue": "تصدیق کی درخواستیں",
  "User Management": "صارفین کا انتظام",
  "My Profile": "میرا پروفائل",
  "Payment Receipt": "ادائیگی کی رسید",
  "Booking Details": "بکنگ کی تفصیلات",
  "Sahulat": "سہولت",
  "workspace": "کا پورٹل",
  "customer": "صارف",
  "provider": "فراہم کنندہ",
  "admin": "منتظم",
  "user": "صارف",
  "Customer": "صارف",
  "Provider": "فراہم کنندہ",
  "Admin": "منتظم",
  "View public website": "ویب سائٹ دیکھیں",
  "Log out": "لاگ آؤٹ",
  "Open menu": "مینو کھولیں",
  "Close menu": "مینو بند کریں",
  "Main navigation": "مرکزی مینو",
  "Signed in as": "لاگ اِن بطور",
  "Switch English / Urdu": "انگریزی یا اردو منتخب کریں",
  "Live": "براہِ راست",
  "Online": "آن لائن",
  "Offline": "آف لائن",
  "Real-time updates connected": "براہِ راست رابطہ فعال ہے",
  "Online · real-time connection unavailable": "انٹرنیٹ دستیاب ہے، براہِ راست رابطہ فعال نہیں",
  "Browser is offline": "براؤزر آف لائن ہے",
  "unread": "ناخواندہ",
  "Customer portal": "صارف کا پورٹل",
  "Welcome back,": "خوش آمدید،",
  "Total bookings": "کل بکنگز",
  "Awaiting provider": "فراہم کنندہ کا انتظار",
  "Active jobs": "جاری کام",
  "Completed": "مکمل",
  "Balance reported by the API": "سرور سے حاصل شدہ بیلنس",
  "Open wallet": "والیٹ کھولیں",
  "Recent bookings": "حالیہ بکنگز",
  "No bookings yet": "ابھی کوئی بکنگ نہیں",
  "Provider hub": "فراہم کنندہ کا مرکز",
  "Open job queue": "کام کی فہرست کھولیں",
  "Verified provider": "تصدیق شدہ فراہم کنندہ",
  "New requests": "نئی درخواستیں",
  "Completed jobs": "مکمل کام",
  "Cancelled": "منسوخ",
  "Platform overview": "پلیٹ فارم کا جائزہ",
  "Simulated revenue": "فرضی آمدنی",
  "Refresh": "تازہ کریں",
  "Back to bookings": "بکنگز پر واپس جائیں",
  "Live status timeline": "بکنگ کی موجودہ حالت",
  "Pay with wallet": "والیٹ سے ادائیگی کریں",
  "Cancel booking": "بکنگ منسوخ کریں",
  "Amount": "رقم",
  "Address": "پتہ",
  "Booked on": "بکنگ کی تاریخ",
  "Rate this service": "اس خدمت کو درجہ دیں"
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
    (key, fallback) => DICT[lang]?.[key] || (lang === 'ur' ? URDU_LABELS[key] : undefined) || DICT.en[key] || fallback || key,
    [lang]
  );

  const value = useMemo(
    () => ({ lang, isRtl: lang === 'ur', toggleLang, t }),
    [lang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
