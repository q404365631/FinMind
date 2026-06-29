# Locale-Aware Formatting

FinMind 支持基于用户 locale 的日期、货币和数字格式化，为全球用户提供本地化的显示体验。

## 概述

所有面向用户的日期、货币和数字显示都通过 `app/src/lib/format.ts` 中的 locale-aware 函数处理。用户可以在账户设置页面选择 preferred locale，选择后会立即生效并持久化到 localStorage。

## 数据流

```
用户在 Account 设置中选择 locale
        │
        ▼
setLocale(locale) → localStorage['fm_locale']
        │
        ▼
window.dispatchEvent('locale_changed')  ← 通知 UI 刷新
        │
        ▼
getLocale() 读取 localStorage → 返回用户 locale
        │
        ▼
formatDate / formatDateTime / formatNumber / formatMoney
        │
        ▼
Intl.DateTimeFormat / Intl.NumberFormat(locale, options)
        │
        ▼
渲染本地化文本到页面
```

## 涉及的文件

| 文件 | 作用 |
|------|------|
| `app/src/lib/format.ts` | 核心 locale-aware 格式化库（getLocale/setLocale/formatDate/formatDateTime/formatNumber/formatMoney） |
| `app/src/lib/currency.ts` | 旧版 currency 模块，已 re-export format.ts 的 formatMoney 保持向后兼容 |
| `app/src/lib/auth.ts` | getCurrency/setCurrency（货币偏好存储，被 formatMoney 使用） |
| `app/src/pages/Account.tsx` | 账户设置页面，包含 locale 选择器 |
| `app/src/pages/Bills.tsx` | 账单页，使用 formatDate/formatNumber |
| `app/src/pages/Budgets.tsx` | 预算页，使用 formatNumber |
| `app/src/pages/Dashboard.tsx` | 仪表盘，使用 formatDate |
| `app/src/pages/Reminders.tsx` | 提醒页，使用 formatDateTime |
| `app/src/__tests__/format.test.ts` | 格式化函数的单元测试 |

## 格式化 API

### `getLocale(): string`

获取当前用户 locale。优先级：
1. `localStorage['fm_locale']`（用户显式设置的偏好）
2. `navigator.language`（浏览器语言）
3. `'en-US'`（默认值）

### `setLocale(locale: string): void`

设置用户 locale 偏好，写入 localStorage 并派发 `locale_changed` 事件。

### `formatDate(value, locale?): string`

格式化日期（不含时间）。`value` 可以是 Date 对象、ISO 字符串或时间戳。

### `formatDateTime(value, locale?): string`

格式化日期时间（含时分）。

### `formatNumber(value, locale?, options?): string`

格式化数字，支持 `Intl.NumberFormatOptions`（如小数位数）。

### `formatMoney(amount, currencyCode?, locale?): string`

格式化货币金额。货币代码优先级：参数 > `getCurrency()` > `'USD'`。

## 支持的 Locale

| Code | 语言 |
|------|------|
| en-US | English (United States) |
| en-GB | English (United Kingdom) |
| hi-IN | हिन्दी (भारत) |
| zh-CN | 中文 (中国) |
| ja-JP | 日本語 |
| ko-KR | 한국어 |
| de-DE | Deutsch |
| fr-FR | Français |
| es-ES | Español |
| pt-BR | Português (Brasil) |
| it-IT | Italiano |
| ru-RU | Русский |
| ar-SA | العربية |

## 使用示例

```typescript
import { formatDate, formatMoney, formatNumber } from '@/lib/format';

// 日期格式化
formatDate('2026-03-15', 'en-US');  // "Mar 15, 2026"
formatDate('2026-03-15', 'zh-CN');  // "2026年3月15日"
formatDate('2026-03-15', 'de-DE');  // "15. März 2026"

// 货币格式化
formatMoney(1234.5, 'USD', 'en-US');  // "$1,234.50"
formatMoney(1234.5, 'INR', 'hi-IN');  // "₹1,234.50"
formatMoney(1234, 'JPY', 'ja-JP');    // "￥1,234"

// 数字格式化
formatNumber(1234567.89, 'en-US');  // "1,234,567.89"
formatNumber(1234567.89, 'de-DE');  // "1.234.567,89"
```

## 测试

```bash
cd app
npm test -- --runInBand format
```

测试覆盖：
- getLocale/setLocale 的存储和事件派发
- formatDate/formatDateTime 在多 locale 下的格式化
- formatNumber 的千位分隔和小数位选项
- formatMoney 的货币符号和多 locale 格式化
- 无效输入的降级处理（NaN、空值、无效货币代码）
- SUPPORTED_LOCALES 的完整性和唯一性
