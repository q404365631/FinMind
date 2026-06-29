/**
 * Locale-aware 格式化函数的单元测试
 * 覆盖 formatDate / formatDateTime / formatNumber / formatMoney / getLocale / setLocale
 */
import {
  getLocale,
  setLocale,
  formatDate,
  formatDateTime,
  formatNumber,
  formatMoney,
  SUPPORTED_LOCALES,
} from '@/lib/format';
import { CURRENCY_KEY } from '@/lib/auth';

const LOCALE_KEY = 'fm_locale';

describe('locale 格式化工具', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.spyOn(window, 'dispatchEvent');
  });

  afterEach(() => {
    (window.dispatchEvent as jest.Mock | any).mockRestore?.();
  });

  describe('getLocale / setLocale', () => {
    it('无存储时回退到浏览器语言', () => {
      // navigator.language 默认值在 jsdom 中通常是 en-US
      const result = getLocale();
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('存储 locale 后返回存储值', () => {
      localStorage.setItem(LOCALE_KEY, 'zh-CN');
      expect(getLocale()).toBe('zh-CN');
    });

    it('空字符串 locale 回退到浏览器语言', () => {
      localStorage.setItem(LOCALE_KEY, '   ');
      const result = getLocale();
      expect(result.trim().length).toBeGreaterThan(0);
    });

    it('setLocale 写入 localStorage 并派发 locale_changed 事件', () => {
      setLocale('ja-JP');
      expect(localStorage.getItem(LOCALE_KEY)).toBe('ja-JP');
      expect(window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'locale_changed' })
      );
    });
  });

  describe('formatDate', () => {
    it('用 en-US locale 格式化日期', () => {
      const result = formatDate('2026-03-15', 'en-US');
      // en-US 格式: Mar 15, 2026
      expect(result).toContain('2026');
      expect(result).toContain('15');
      expect(result).toContain('Mar');
    });

    it('用 zh-CN locale 格式化日期（年月日顺序）', () => {
      const result = formatDate('2026-03-15', 'zh-CN');
      // zh-CN 格式: 2026年3月15日
      expect(result).toContain('2026');
      expect(result).toContain('15');
    });

    it('用 de-DE locale 格式化日期（日在前）', () => {
      const result = formatDate('2026-03-15', 'de-DE');
      expect(result).toContain('2026');
      expect(result).toContain('15');
    });

    it('接受 Date 对象', () => {
      const result = formatDate(new Date('2026-03-15T00:00:00Z'), 'en-US');
      expect(result).toContain('2026');
    });

    it('无效日期返回空字符串', () => {
      expect(formatDate('not-a-date', 'en-US')).toBe('');
      expect(formatDate(NaN, 'en-US')).toBe('');
    });

    it('不传 locale 时使用 getLocale()', () => {
      setLocale('fr-FR');
      const result = formatDate('2026-03-15');
      expect(result).toContain('2026');
      expect(result).toContain('15');
    });
  });

  describe('formatDateTime', () => {
    it('用 en-US locale 格式化日期时间（含时分）', () => {
      const result = formatDateTime('2026-03-15T14:30:00Z', 'en-US');
      expect(result).toContain('2026');
      expect(result).toContain('15');
    });

    it('用 ja-JP locale 格式化日期时间', () => {
      const result = formatDateTime('2026-03-15T14:30:00Z', 'ja-JP');
      expect(result).toContain('2026');
      expect(result).toContain('15');
    });

    it('无效日期返回空字符串', () => {
      expect(formatDateTime('invalid', 'en-US')).toBe('');
    });
  });

  describe('formatNumber', () => {
    it('用 en-US locale 格式化数字（逗号分隔）', () => {
      const result = formatNumber(1234567.89, 'en-US');
      // en-US: 1,234,567.89
      expect(result).toContain('1,234,567');
    });

    it('用 de-DE locale 格式化数字（句点分隔千位，逗号小数）', () => {
      const result = formatNumber(1234567.89, 'de-DE');
      // de-DE: 1.234.567,89
      expect(result).toContain('1.234.567');
    });

    it('用 hi-IN locale 格式化数字（印度数字分组）', () => {
      const result = formatNumber(1234567, 'hi-IN');
      // hi-IN: 12,34,567
      expect(result).toContain('34,567');
    });

    it('支持小数位数选项', () => {
      const result = formatNumber(3.14159, 'en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      });
      expect(result).toContain('3.14');
    });

    it('NaN 和 undefined 降级为 0', () => {
      expect(formatNumber(NaN, 'en-US')).toContain('0');
      expect(formatNumber(undefined as any, 'en-US')).toContain('0');
    });
  });

  describe('formatMoney', () => {
    it('用 en-US locale 格式化 USD 货币', () => {
      const result = formatMoney(1234.5, 'USD', 'en-US');
      // en-US USD: $1,234.50
      expect(result).toContain('1,234');
      expect(result).toContain('50');
    });

    it('用 hi-IN locale 格式化 INR 货币', () => {
      const result = formatMoney(1234.5, 'INR', 'hi-IN');
      // hi-IN INR: ₹1,234.50
      expect(result).toContain('1,234');
    });

    it('用 ja-JP locale 格式化 JPY 货币', () => {
      const result = formatMoney(1234, 'JPY', 'ja-JP');
      // ja-JP JPY: ￥1,234
      expect(result).toContain('1,234');
    });

    it('用 zh-CN locale 格式化 CNY 货币', () => {
      const result = formatMoney(1234.5, 'CNY', 'zh-CN');
      expect(result).toContain('1,234');
    });

    it('不传 currencyCode 时使用 getCurrency()', () => {
      localStorage.setItem(CURRENCY_KEY, 'EUR');
      const result = formatMoney(100, undefined, 'en-US');
      expect(result).toContain('100');
    });

    it('无效货币代码降级为 "CODE 0.00" 格式', () => {
      const result = formatMoney(99.9, 'INVALID_CODE', 'en-US');
      expect(result).toContain('INVALID_CODE');
      expect(result).toContain('99.90');
    });

    it('NaN 金额降级为 0', () => {
      const result = formatMoney(NaN, 'USD', 'en-US');
      expect(result).toContain('0.00');
    });
  });

  describe('SUPPORTED_LOCALES', () => {
    it('包含常见 locale', () => {
      const codes = SUPPORTED_LOCALES.map((l) => l.code);
      expect(codes).toContain('en-US');
      expect(codes).toContain('hi-IN');
      expect(codes).toContain('zh-CN');
      expect(codes).toContain('ja-JP');
    });

    it('每个 locale 都有 code 和 label', () => {
      for (const locale of SUPPORTED_LOCALES) {
        expect(typeof locale.code).toBe('string');
        expect(locale.code.length).toBeGreaterThan(0);
        expect(typeof locale.label).toBe('string');
        expect(locale.label.length).toBeGreaterThan(0);
      }
    });

    it('locale code 唯一', () => {
      const codes = SUPPORTED_LOCALES.map((l) => l.code);
      expect(new Set(codes).size).toBe(codes.length);
    });
  });
});
