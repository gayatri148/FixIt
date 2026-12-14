import { createContext, useContext, useState } from 'react';

const TRANSLATIONS = {
  en: {
    navHome: 'Home',
    navExplore: 'Explore Issues',
    navTrack: 'Track Complaint',
    navAdmin: 'Admin Login',
    navDashboard: 'Admin Dashboard',
    reportIssue: 'Report an Issue',
    heroTitle: 'Report Civic Issues. Track Real Resolution.',
    heroSubtitle:
      'FixIt connects citizens directly with municipal teams to report potholes, broken streetlights, water leaks, sanitation issues, and public safety hazards with full transparency.',
    viewMap: 'View Public Issue Map',
    searchPlaceholder: 'Search by issue title, street, locality, or reference ID...',
    searchBtn: 'Search',
    howItWorks: 'How FixIt Works',
    issueCategories: 'Issue Categories',
    recentIssues: 'Recently Reported Issues',
    exploreIssuesTitle: 'Explore Civic Issues',
    trackComplaintTitle: 'Track Your Complaint',
  },
  hi: {
    navHome: 'होम',
    navExplore: 'समस्याएं देखें',
    navTrack: 'शिकायत ट्रैक करें',
    navAdmin: 'एडमिन लॉगिन',
    navDashboard: 'एडमिन डैशबोर्ड',
    reportIssue: 'समस्या दर्ज करें',
    heroTitle: 'नागरिक समस्याएं दर्ज करें। वास्तविक समाधान ट्रैक करें।',
    heroSubtitle:
      'FixIt नागरिकों को गड्ढों, टूटी स्ट्रीटलाइट्स, पानी के रिसाव, स्वच्छता और सार्वजनिक सुरक्षा समस्याओं की रिपोर्ट करने के लिए सीधे नगर निगम टीमों से जोड़ता है।',
    viewMap: 'सार्वजनिक मानचित्र देखें',
    searchPlaceholder: 'शीर्षक, सड़क, क्षेत्र या संदर्भ आईडी से खोजें...',
    searchBtn: 'खोजें',
    howItWorks: 'FixIt कैसे काम करता है',
    issueCategories: 'समस्या श्रेणियाँ',
    recentIssues: 'हाल ही में दर्ज समस्याएं',
    exploreIssuesTitle: 'नागरिक समस्याएं खोजें',
    trackComplaintTitle: 'अपनी शिकायत ट्रैक करें',
  },
  es: {
    navHome: 'Inicio',
    navExplore: 'Explorar Problemas',
    navTrack: 'Rastrear Queja',
    navAdmin: 'Acceso Admin',
    navDashboard: 'Panel Admin',
    reportIssue: 'Reportar un Problema',
    heroTitle: 'Reporta Problemas Cívicos. Sigue la Solución Real.',
    heroSubtitle:
      'FixIt conecta a los ciudadanos con equipos municipales para reportar baches, alumbrado dañado, fugas de agua y riesgos de seguridad pública con total transparencia.',
    viewMap: 'Ver Mapa Público',
    searchPlaceholder: 'Buscar por título, calle, localidad o ID...',
    searchBtn: 'Buscar',
    howItWorks: 'Cómo Funciona FixIt',
    issueCategories: 'Categorías de Problemas',
    recentIssues: 'Problemas Reportados Recientemente',
    exploreIssuesTitle: 'Explorar Problemas Cívicos',
    trackComplaintTitle: 'Rastrear Tu Queja',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('fixit_lang') || 'en');

  function changeLanguage(nextLang) {
    setLang(nextLang);
    localStorage.setItem('fixit_lang', nextLang);
  }

  function t(key) {
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
  }

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
