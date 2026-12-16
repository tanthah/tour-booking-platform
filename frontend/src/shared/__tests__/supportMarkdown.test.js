import { describe, it, expect } from 'vitest';
import {
  extractSupportDocumentSource,
  parseInlineTokens,
  parseSupportMarkdown,
} from '../utils/supportMarkdown';

describe('supportMarkdown utility', () => {
  it('parses headings, paragraphs, lists with sub-items, blockquotes, and tables', () => {
    const sample = `
## I) Quy định chung
Đoạn mở đầu có **chữ đậm** và \`D-16\`.

1. **Phương thức thanh toán:**
  - ZaloPay QR động
  - Thanh toán tại quầy
2. **Thời hạn giữ chỗ:** 15 phút.

> Lưu ý quan trọng về hoàn tiền trong **7 ngày**.

| Mốc thời gian | Mức phí |
| --- | --- |
| Trên 20 ngày | **3%** |
| ≤ 5 ngày | **100%** |
`;
    const blocks = parseSupportMarkdown(sample);
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'p', 'ol', 'blockquote', 'table']);
    expect(blocks[0].text).toBe('I) Quy định chung');
    expect(blocks[2].items).toHaveLength(2);
    expect(blocks[2].items[0].subItems).toEqual(['ZaloPay QR động', 'Thanh toán tại quầy']);
    expect(blocks[4].headers).toEqual(['Mốc thời gian', 'Mức phí']);
    expect(blocks[4].rows).toEqual([
      ['Trên 20 ngày', '**3%**'],
      ['≤ 5 ngày', '**100%**'],
    ]);
  });

  it('remains backward-compatible with legacy Roman headings, bullets, and sections[]', () => {
    const legacySource = extractSupportDocumentSource({
      content: '',
      sections: [
        { heading: 'Câu chuyện thương hiệu', body: 'Nội dung cũ.' },
        { heading: 'Cam kết', body: '• Minh bạch\n• An toàn' },
      ],
    });
    const blocks = parseSupportMarkdown(legacySource);
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'p', 'h2', 'ul']);
    expect(blocks[3].items.map((i) => i.text)).toEqual(['Minh bạch', 'An toàn']);

    const romanBlocks = parseSupportMarkdown('I) QUY ĐỊNH CHUNG\n• Mục một');
    expect(romanBlocks.map((b) => b.type)).toEqual(['h2', 'ul']);
  });

  it('tokenizes inline bold and code safely as plain data tokens', () => {
    const tokens = parseInlineTokens('Áp dụng **cọc 30%** trước `D-16` <script>alert(1)</script>');
    expect(tokens).toEqual([
      { type: 'text', value: 'Áp dụng ' },
      { type: 'strong', value: 'cọc 30%' },
      { type: 'text', value: ' trước ' },
      { type: 'code', value: 'D-16' },
      { type: 'text', value: ' <script>alert(1)</script>' },
    ]);
  });
});
