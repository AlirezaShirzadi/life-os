import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import "@fontsource-variable/vazirmatn/index.css";
const dictionary: Record<string, string> = {
  "Search workspace": "جستجو در فضای کار",
  Results: "نتایج",
  "Favorites & recent": "علاقه‌مندی‌ها و موارد اخیر",
  "Quick add": "افزودن سریع",
  "View all": "نمایش همه",
  All: "همه",
  Remaining: "باقی‌مانده",
  Completed: "انجام‌شده",
  More: "بیشتر",
  "Show password": "نمایش گذرواژه",
  "Hide password": "پنهان کردن گذرواژه",
  "Quick task": "کار سریع",
  "New task": "کار جدید",
  "Back to top": "بازگشت به بالا",
  Workspace: "فضای کار",
  "All done": "همه کارها انجام شد",
  "No completed tasks": "هنوز کاری انجام نشده",
  "Clear search": "پاک کردن جستجو",
  Dashboard: "داشبورد",
  Today: "امروز",
  Tasks: "کارها",
  "Knowledge base": "دانشنامه",
  Commands: "دستورها",
  "Quick notes": "یادداشت‌های سریع",
  Trash: "سطل زباله",
  Settings: "تنظیمات",
  PLAN: "برنامه‌ریزی",
  LIBRARY: "کتابخانه",
  WORKSPACE: "فضای کار",
  "My day": "روز من",
  "Day plan": "برنامه روز",
  "Back to today": "بازگشت به امروز",
  Overdue: "عقب‌افتاده",
  Task: "کار",
  Article: "مقاله",
  Command: "دستور",
  Note: "یادداشت",
  Restore: "بازیابی",
  Complete: "انجام",
  Add: "افزودن",
  Search: "جستجو در",
  Preferences: "ترجیحات",
  Appearance: "ظاهر",
  "Time zone": "منطقه زمانی",
  Storage: "ذخیره‌سازی",
  system: "سیستم",
  dark: "تیره",
  light: "روشن",
  Language: "زبان",
  Calendar: "تقویم",
  Jalali: "هجری شمسی",
  Gregorian: "میلادی",
  "Sign out": "خروج",
  "Sign in": "ورود",
  Username: "نام کاربری",
  Password: "رمز عبور",
  "Welcome back": "خوش آمدید",
  "Personal workspace": "فضای کار شخصی",
  "Owner access only": "فقط برای مالک حساب",
  "Incorrect username or password.": "نام کاربری یا رمز عبور اشتباه است.",
  "Signing in…": "در حال ورود…",
  "Cannot reach the server.": "اتصال به سرور برقرار نشد.",
  "Opening workspace…": "در حال بارگذاری…",
  Exit: "خروج",
  Offline: "آفلاین",
  "Saving…": "در حال ذخیره…",
  "Sync failed": "خطای همگام‌سازی",
  "Cloud connected": "متصل به فضای ابری",
  "Export private backup": "دریافت نسخه پشتیبان خصوصی",
  "Restore JSON into this empty workspace":
    "بازیابی فایل JSON در فضای کار خالی",
  "No matches.": "موردی پیدا نشد.",
  "Nothing here yet.": "هنوز چیزی اینجا نیست.",
  Favorite: "علاقه‌مندی",
  Close: "بستن",
  Template: "الگو",
  "Start with a template…": "شروع با یک الگو…",
  Title: "عنوان",
  "Start date": "تاریخ شروع",
  Repeat: "تکرار",
  Priority: "اولویت",
  Urgent: "فوری",
  High: "زیاد",
  Normal: "معمولی",
  Low: "کم",
  Once: "یک بار",
  Daily: "روزانه",
  Weekdays: "دوشنبه تا جمعه",
  Weekly: "هفتگی",
  Monthly: "ماهانه",
  Yearly: "سالانه",
  "Shell / category": "محیط اجرا / دسته‌بندی",
  Category: "دسته‌بندی",
  Details: "جزئیات",
  Markdown: "مارک‌داون",
  Edit: "ویرایش",
  Preview: "پیش‌نمایش",
  Save: "ذخیره",
  Copy: "کپی",
  Copied: "کپی شد",
  "Select and copy manually": "متن را انتخاب و کپی کنید",
  "Discard unsaved edits?": "تغییرات ذخیره‌نشده کنار گذاشته شوند؟",
  "Move this item and any recurring series to Trash?":
    "این مورد و تکرارهای آن به سطل زباله منتقل شوند؟",
  "Toggle navigation": "نمایش یا پنهان کردن منو",
  "Previous week": "هفته قبل",
  "Next week": "هفته بعد",
  "Previous month": "ماه قبل",
  "Next month": "ماه بعد",
  "How to Tunnel My VPN": "نحوه تونل کردن VPN",
  "Configuring a Proxy for One Terminal": "تنظیم پروکسی برای یک ترمینال",
  "Deploying a Frontend Application": "انتشار برنامه فرانت‌اند",
  "Git Troubleshooting": "عیب‌یابی گیت",
  "Import previous device data": "انتقال اطلاعات قبلی این مرورگر",
  "Change password": "تغییر رمز عبور",
  "New password": "رمز عبور جدید",
  "Password updated": "رمز عبور تغییر کرد",
};
export type Lang = "fa" | "en";
export type Cal = "persian" | "gregory";
function usePreferences() {
  const [lang, L] = useState<Lang>(
    localStorage.getItem("life-lang") === "en" ? "en" : "fa",
  );
  const [cal, C] = useState<Cal>(
    localStorage.getItem("life-cal") === "gregory" ? "gregory" : "persian",
  );
  const fa = lang === "fa",
    jalali = cal === "persian";
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = fa ? "rtl" : "ltr";
    localStorage.setItem("life-lang", lang);
    localStorage.setItem("life-cal", cal);
  }, [lang, cal, fa]);
  const t = (key: string) => (fa ? (dictionary[key] ?? key) : key);
  const fmt = (
    day: string,
    opts: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  ) =>
    new Date(day).toLocaleDateString(fa ? "fa-IR" : "en-US", {
      ...opts,
      calendar: cal,
      timeZone: "UTC",
    });
  const n = (num: number) => num.toLocaleString(fa ? "fa-IR" : "en-US");
  return { lang, cal, L, C, fa, jalali, t, fmt, n };
}
const Locale = createContext<ReturnType<typeof usePreferences> | null>(null);
export const useLocale = () => useContext(Locale)!;
export function LocaleProvider({ children }: { children: ReactNode }) {
  const value = usePreferences();
  return <Locale.Provider value={value}>{children}</Locale.Provider>;
}
