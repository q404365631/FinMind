/**
 * Locale-aware 格式化工具库
 *
 * 提供日期、货币、数字的 locale-aware 格式化函数。
 * 用户 locale 优先从 localStorage 读取，其次从浏览器语言检测，默认 en-US。
 *
 * 相关 issue: #131 Locale-aware date, currency & number formatting
 */

import { getCurrency } from '@/lib/auth';

const LOCALE_KEY = 'fm_locale';

/** 支持的 locale 列表（用于设置页面的下拉选择） */
export const SUPPORTED_LOCALES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'en-US', label: 'English (United States)' },
  { code: 'en-GB', label: 'English (United Kingdom)' },
  { code: 'hi-IN', label: 'हिन्दी (भारत)' },
  { code: 'zh-CN', label: '中文 (中国)' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'ko-KR', label: '한국어' },
  { code: 'de-DE', label: 'Deutsch' },
  { code: 'fr-FR', label: 'Français' },
  { code: 'es-ES', label: 'Español' },
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'ru-RU', label: 'Русский' },
  { code: 'ar-SA', label: 'العربية' },
];

/**
 * 获取当前用户的 locale。
 * 优先级：localStorage 用户偏好 > 浏览器语言 > 默认 en-US
 */
export function getLocale(): string {
  try {
    const stored = localStorage.getItem(LOCALE_KEY);
    if (stored && stored.trim()) return stored;
  } catch {
    // localStorage 不可用（如 SSR 或隐私模式），继续降级
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language;
  }
  return 'en-US';
}

/** 设置用户 locale 偏好，并派发事件通知 UI 刷新 */
export function setLocale(locale: string): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // 隐私模式下 localStorage 可能不可用，忽略错误
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('locale_changed'));
  }
}

/** 将输入转换为 Date 对象，无效时返回 null */
function toDate(value: Date | string | number): Date | null {
  if (value instanceof Date) return value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * 按用户 locale 格式化日期（不含时间）。
 * @param value 日期对象、ISO 字符串或时间戳
 * @param locale 可选 locale 覆盖（不传则使用 getLocale()）
 */
export function formatDate(value: Date | string | number, locale?: string): string {
  const d = toDate(value);
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat(locale || getLocale(), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/**
 * 按用户 locale 格式化日期时间（含时间）。
 * @param value 日期对象、ISO 字符串或时间戳
 * @param locale 可选 locale 覆盖
 */
export function formatDateTime(value: Date | string | number, locale?: string): string {
  const d = toDate(value);
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat(locale || getLocale(), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

/**
 * 按用户 locale 格式化数字。
 * @param value 数值
 * @param locale 可选 locale 覆盖
 * @param options Intl.NumberFormatOptions 选项（如小数位数）
 */
export function formatNumber(
  value: number,
  locale?: string,
  options?: Intl.NumberFormatOptions
): string {
  try {
    return new Intl.NumberFormat(locale || getLocale(), options).format(Number(value || 0));
  } catch {
    return String(value);
  }
}

/**
 * 按用户 locale 和货币格式化金额。
 * 货币代码优先级：参数 > 用户偏好 (getCurrency) > USD。
 * @param amount 金额数值
 * @param currencyCode 可选 ISO 4217 货币代码（如 USD、INR、CNY）
 * @param locale 可选 locale 覆盖
 */
export function formatMoney(
  amount: number,
  currencyCode?: string,
  locale?: string
): string {
  const currency = (currencyCode || getCurrency() || 'USD').toUpperCase();
  try {
    return new Intl.NumberFormat(locale || getLocale(), {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  } catch {
    // 货币代码无效时降级为 "CODE 0.00" 格式
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}
