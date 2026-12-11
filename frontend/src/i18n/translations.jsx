import React, { createContext, useContext, useState } from 'react';

const dict = {
  EN: {
    brandSub: 'SMART BLOOD NETWORK',
    navDonors: 'Find Donors',
    navRequests: 'Blood Requests',
    navClubs: 'Clubs',
    navAnalytics: 'Analytics',
    navDashboard: 'Dashboard',
    navLogin: 'Log in',
    navJoin: 'Join PulseLink',
    heroEyebrow: "BANGLADESH'S SMART BLOOD NETWORK",
    heroTitle1: 'One donation.',
    heroTitle2: 'A thousand',
    heroTitle3: 'hopes.',
    heroSub: 'When every second matters, finding the right blood donor should be simple. PulseLink brings donors and people in need together — faster, safer, and closer.',
    btnRequestBlood: 'Request Blood',
    btnFindDonor: 'Find a Donor',
    trustLine: 'Private contact. Verified workflows. Community-powered.',
    statDonors: 'Registered donors',
    statRequests: 'Active requests',
    statCompleted: 'Completed cases',
    statGroups: 'Blood groups',
    donorsTitle: 'Find your match.',
    donorsSub: 'Search available donors by blood group and location. Personal contact details stay private until a donor accepts.',
    compatToggle: 'Auto-match compatible donor groups',
    compatHint: 'Matching donor groups:',
    searchPlaceholder: 'Search name or area',
    allGroups: 'All blood groups',
    allDistricts: 'All districts',
    btnSearch: 'Search',
    btnRequestContact: 'Request contact',
    eligible: 'Eligible',
    recovery: 'Recovery period',
    available: 'Available',
    unavailable: 'Unavailable',
    requestsTitle: 'Every request matters.',
    btnNewRequest: 'New request',
    btnPublish: 'Publish request',
    tabAll: 'All requests',
    tabMine: 'My requests',
    dashHello: 'Hello,',
    dashSub: 'Your activity, donor status and connections — all in one place.',
    dashMyReq: 'My blood requests',
    dashIncoming: 'Incoming donor contact requests',
    dashAccepted: 'Accepted donor connections',
    dashNotes: 'Notifications',
    btnAccept: 'Accept',
    btnReject: 'Reject',
    btnMarkRead: 'Mark all read'
  },
  BN: {
    brandSub: 'স্মার্ট রক্তদান নেটওয়ার্ক',
    navDonors: 'ডোনার খুঁজুন',
    navRequests: 'রক্তের অনুরোধ',
    navClubs: 'ব্লাড ক্লাব',
    navAnalytics: 'অ্যানালিটিক্স',
    navDashboard: 'ড্যাশবোর্ড',
    navLogin: 'লগ ইন',
    navJoin: 'যুক্ত হোন',
    heroEyebrow: 'বাংলাদেশের স্মার্ট রক্তদান নেটওয়ার্ক',
    heroTitle1: 'এক ব্যাগ রক্ত,',
    heroTitle2: 'হাজারো প্রাণের',
    heroTitle3: 'নতুন আশা।',
    heroSub: 'জরুরি মুহূর্তে সঠিক রক্তদাতা খোঁজা হোক সহজ ও নিরাপদ। পালসলিঙ্ক বিশ্ববিদ্যালয়ের শিক্ষার্থী ও সাধারণ রক্তদাতাদের একসাথে যুক্ত করে।',
    btnRequestBlood: 'রক্তের অনুরোধ করুন',
    btnFindDonor: 'ডোনার খুঁজুন',
    trustLine: 'নিরাপদ যোগাযোগ। ভেরিফায়েড সিস্টেম। কমিউনিটি চালিত।',
    statDonors: 'নিবন্ধিত ডোনার',
    statRequests: 'সক্রিয় অনুরোধ',
    statCompleted: 'সফল রক্তদান',
    statGroups: 'রক্তের গ্রুপ',
    donorsTitle: 'সঠিক ডোনার খুঁজুন।',
    donorsSub: 'রক্তের গ্রুপ ও এলাকা অনুযায়ী ডোনার খুঁজুন। ডোনার সম্মতি দেওয়ার আগে ব্যক্তিগত নম্বর গোপন থাকে।',
    compatToggle: 'সকল উপযুক্ত (Compatible) রক্তের গ্রুপ অটো-ম্যাচ করুন',
    compatHint: 'ম্যাচিং ডোনার গ্রুপ:',
    searchPlaceholder: 'নাম বা এলাকা দিয়ে খুঁজুন',
    allGroups: 'সব রক্তের গ্রুপ',
    allDistricts: 'সব জেলা',
    btnSearch: 'খুঁজুন',
    btnRequestContact: 'যোগাযোগের অনুরোধ পাঠান',
    eligible: 'রক্তদানে উপযুক্ত',
    recovery: 'বিরতিতে আছেন',
    available: 'এখন পাওয়া যাবে',
    unavailable: 'অনুপলব্ধ',
    requestsTitle: 'প্রতিটি অনুরোধ গুরুত্বপূর্ণ।',
    btnNewRequest: 'নতুন অনুরোধ',
    btnPublish: 'অনুরোধ প্রকাশ করুন',
    tabAll: 'সব অনুরোধ',
    tabMine: 'আমার অনুরোধ',
    dashHello: 'স্বাগতম,',
    dashSub: 'আপনার কার্যক্রম, ডোনার স্ট্যাটাস এবং যোগাযোগের তালিকা এক জায়গায়।',
    dashMyReq: 'আমার রক্তের অনুরোধ',
    dashIncoming: 'আগত ডোনার যোগাযোগের অনুরোধ',
    dashAccepted: 'গৃহীত ডোনার সংযোগ',
    dashNotes: 'নোটিফিকেশন',
    btnAccept: 'গ্রহণ করুন',
    btnReject: 'প্রত্যাখ্যান',
    btnMarkRead: 'সব পড়া হয়েছে'
  }
};

const LanguageContext = createContext({ lang: 'EN', setLang: () => {}, t: k => k });

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('pulselink_lang') || 'EN');

  const toggleLang = () => {
    setLang(prev => {
      const next = prev === 'EN' ? 'BN' : 'EN';
      localStorage.setItem('pulselink_lang', next);
      document.documentElement.style.fontFamily =
        next === 'BN' ? "'Hind Siliguri', sans-serif" : "'Plus Jakarta Sans', sans-serif";
      return next;
    });
  };

  const t = key => dict[lang]?.[key] || dict.EN[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);