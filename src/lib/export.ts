import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableCell, TableRow, WidthType, BorderStyle, ImageRun, LineRuleType } from 'docx';
import type { Article, Chapter, EditorSettings, ExportSettings } from '@/types';

// 厘米转 twip (1cm = 567 twip)
const cmToTwip = (cm: number) => Math.round(cm * 567);

// 磅转 half-point (1pt = 2 half-point)
const ptToHalfPoint = (pt: number) => Math.round(pt * 2);

// 磅转 twip (1pt = 20 twip)
const ptToTwip = (pt: number) => Math.round(pt * 20);

// 获取对齐方式
function getAlignment(alignment: string): typeof AlignmentType[keyof typeof AlignmentType] {
  switch (alignment) {
    case 'left': return AlignmentType.LEFT;
    case 'center': return AlignmentType.CENTER;
    case 'right': return AlignmentType.RIGHT;
    case 'justify': return AlignmentType.JUSTIFIED;
    case 'both': return AlignmentType.DISTRIBUTE;
    default: return AlignmentType.LEFT;
  }
}

// 获取行距类型和值
function getLineSpacing(type: string, value: number): { line: number; lineRule?: typeof LineRuleType[keyof typeof LineRuleType] } {
  switch (type) {
    case 'single':
      return { line: 240, lineRule: LineRuleType.AUTO };
    case 'oneHalf':
      return { line: 360, lineRule: LineRuleType.AUTO };
    case 'double':
      return { line: 480, lineRule: LineRuleType.AUTO };
    case 'exact':
      // 固定值：磅转 twip
      return { line: ptToTwip(value), lineRule: LineRuleType.EXACT };
    case 'atLeast':
      // 最小值：磅转 twip
      return { line: ptToTwip(value), lineRule: LineRuleType.AT_LEAST };
    case 'auto':
    default:
      // 自动行距
      return { line: 240, lineRule: LineRuleType.AUTO };
  }
}

// 获取段前/段后间距
function getSpacing(spaceValue: number, spaceUnit: 'pt' | 'line', _fontSize: number): number {
  if (spaceUnit === 'pt') {
    // 磅直接转 twip
    return ptToTwip(spaceValue);
  } else {
    // 行转 twip（1行 = 240 twip）
    return Math.round(spaceValue * 240);
  }
}

// 创建带中西文字体的 TextRun
function createTextRun(text: string, settings: ExportSettings, style: {
  bold?: boolean;
  italics?: boolean;
  strike?: boolean;
  size?: number;
  color?: string;
  highlight?: string;
  fontName?: string;
  fontWesternName?: string;
} = {}): TextRun[] {
  const runs: TextRun[] = [];
  
  // 确定使用哪种字体
  const chineseFont = style.fontName || settings.font.name;
  const westernFont = style.fontWesternName || settings.font.westernName;
  
  // 将文本按中英文分割
  const segments = text.split(/([\u4e00-\u9fa5]+|[^\u4e00-\u9fa5]+)/).filter(s => s);
  
  segments.forEach(segment => {
    const isChinese = /[\u4e00-\u9fa5]/.test(segment);
    runs.push(new TextRun({
      text: segment,
      font: isChinese ? chineseFont : westernFont,
      size: ptToHalfPoint(style.size || settings.font.size),
      color: (style.color || settings.font.color).replace('#', ''),
      bold: style.bold,
      italics: style.italics,
      strike: style.strike,
      highlight: style.highlight as any,
    }));
  });
  
  return runs;
}

// 解析 HTML 内容为文档元素
function parseHtmlToDocxElements(content: string, settings: EditorSettings): (Paragraph | Table)[] {
  const elements: (Paragraph | Table)[] = [];
  const exportSettings = settings.exportSettings;

  if (!content) return elements;

  // 创建一个临时 DOM 元素来解析 HTML
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'text/html');
  const body = doc.body;

  // 遍历所有子节点
  for (const node of Array.from(body.childNodes)) {
    const parsed = parseNode(node, exportSettings);
    if (parsed) {
      if (Array.isArray(parsed)) {
        elements.push(...parsed);
      } else {
        elements.push(parsed);
      }
    }
  }

  return elements;
}

// 解析单个节点
function parseNode(node: Node, settings: ExportSettings): Paragraph | Table | (Paragraph | Table)[] | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim();
    if (text) {
      return createParagraph(text, settings);
    }
    return null;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();

  switch (tagName) {
    case 'h1':
      return createHeading(element.textContent || '', 1, settings);

    case 'h2':
      return createHeading(element.textContent || '', 2, settings);

    case 'h3':
      return createHeading(element.textContent || '', 3, settings);

    case 'p':
      return parseParagraph(element, settings);

    case 'ul':
    case 'ol':
      return parseList(element, tagName === 'ol', settings);

    case 'blockquote':
      return parseBlockquote(element, settings);

    case 'table':
      return parseTable(element, settings);

    case 'img':
      return parseImage(element, settings);

    case 'figure':
      return parseFigure(element, settings);

    case 'br':
      return null;

    default:
      // 对于未知标签，尝试获取文本内容
      const text = element.textContent?.trim();
      if (text) {
        return createParagraph(text, settings);
      }
      return null;
  }
}

// 创建普通段落
function createParagraph(text: string, settings: ExportSettings): Paragraph {
  const lineSpacing = getLineSpacing(
    settings.paragraph.lineSpacingType,
    settings.paragraph.lineSpacingValue
  );
  
  return new Paragraph({
    children: createTextRun(text, settings),
    alignment: getAlignment(settings.paragraph.alignment),
    spacing: {
      before: getSpacing(settings.paragraph.spaceBefore, settings.paragraph.spaceBeforeUnit, settings.font.size),
      after: getSpacing(settings.paragraph.spaceAfter, settings.paragraph.spaceAfterUnit, settings.font.size),
      line: lineSpacing.line,
      lineRule: lineSpacing.lineRule,
    },
    indent: settings.paragraph.firstLineIndent > 0 ? {
      firstLine: ptToTwip(settings.font.size * settings.paragraph.firstLineIndent),
    } : undefined,
  });
}

// 创建标题
function createHeading(text: string, level: 1 | 2 | 3, settings: ExportSettings): Paragraph {
  const headingStyle = settings.headings[`h${level}` as 'h1' | 'h2' | 'h3'];
  const headingLevel = level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;

  return new Paragraph({
    children: createTextRun(text, settings, {
      size: headingStyle.fontSize,
      bold: headingStyle.bold,
      color: headingStyle.color,
      fontName: headingStyle.fontName,
      fontWesternName: headingStyle.fontWesternName,
    }),
    heading: headingLevel,
    alignment: getAlignment(headingStyle.alignment),
    spacing: {
      before: ptToTwip(headingStyle.spaceBefore),
      after: ptToTwip(headingStyle.spaceAfter),
    },
  });
}

// 解析段落
function parseParagraph(element: Element, settings: ExportSettings): Paragraph {
  const children: TextRun[] = [];
  const lineSpacing = getLineSpacing(
    settings.paragraph.lineSpacingType,
    settings.paragraph.lineSpacingValue
  );

  parseInlineElements(element, children, settings, {});

  // 检查是否是图片/表格题注
  const className = element.getAttribute('class') || '';
  const isCaption = className.includes('image-caption') || className.includes('table-caption') || className.includes('caption');

  return new Paragraph({
    children: children.length > 0 ? children : createTextRun(element.textContent || '', settings),
    alignment: isCaption ? AlignmentType.CENTER : getAlignment(settings.paragraph.alignment),
    spacing: {
      before: isCaption ? ptToTwip(6) : getSpacing(settings.paragraph.spaceBefore, settings.paragraph.spaceBeforeUnit, settings.font.size),
      after: isCaption ? ptToTwip(12) : getSpacing(settings.paragraph.spaceAfter, settings.paragraph.spaceAfterUnit, settings.font.size),
      line: lineSpacing.line,
      lineRule: lineSpacing.lineRule,
    },
    indent: !isCaption && settings.paragraph.firstLineIndent > 0 ? {
      firstLine: ptToTwip(settings.font.size * settings.paragraph.firstLineIndent),
    } : undefined,
  });
}

// 解析行内元素
function parseInlineElements(
  element: Element | ChildNode,
  children: TextRun[],
  settings: ExportSettings,
  style: { bold?: boolean; italic?: boolean; strike?: boolean; highlight?: string }
) {
  for (const node of Array.from(element.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (text) {
        const runs = createTextRun(text, settings, {
          bold: style.bold,
          italics: style.italic,
          strike: style.strike,
          highlight: style.highlight,
        });
        children.push(...runs);
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const tagName = el.tagName.toLowerCase();
      const newStyle = { ...style };

      switch (tagName) {
        case 'strong':
        case 'b':
          newStyle.bold = true;
          break;
        case 'em':
        case 'i':
          newStyle.italic = true;
          break;
        case 's':
        case 'del':
        case 'strike':
          newStyle.strike = true;
          break;
        case 'mark':
          newStyle.highlight = 'yellow';
          break;
        case 'br':
          children.push(new TextRun({ text: '', break: 1 }));
          continue;
      }

      parseInlineElements(el, children, settings, newStyle);
    }
  }
}

// 解析列表
function parseList(element: Element, ordered: boolean, settings: ExportSettings): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const items = element.querySelectorAll(':scope > li');
  const lineSpacing = getLineSpacing(
    settings.paragraph.lineSpacingType,
    settings.paragraph.lineSpacingValue
  );

  items.forEach((item, index) => {
    const prefix = ordered ? `${index + 1}. ` : '• ';
    const text = prefix + (item.textContent || '');
    paragraphs.push(new Paragraph({
      children: createTextRun(text, settings),
      spacing: {
        before: getSpacing(settings.paragraph.spaceBefore / 2, settings.paragraph.spaceBeforeUnit, settings.font.size),
        after: getSpacing(settings.paragraph.spaceAfter / 2, settings.paragraph.spaceAfterUnit, settings.font.size),
        line: lineSpacing.line,
        lineRule: lineSpacing.lineRule,
      },
      indent: { left: 720 },
    }));
  });

  return paragraphs;
}

// 解析引用块
function parseBlockquote(element: Element, settings: ExportSettings): Paragraph {
  const lineSpacing = getLineSpacing(
    settings.paragraph.lineSpacingType,
    settings.paragraph.lineSpacingValue
  );
  
  return new Paragraph({
    children: createTextRun(element.textContent || '', settings, {
      color: '#666666',
      italics: true,
    }),
    spacing: {
      before: getSpacing(settings.paragraph.spaceBefore * 2, settings.paragraph.spaceBeforeUnit, settings.font.size),
      after: getSpacing(settings.paragraph.spaceAfter * 2, settings.paragraph.spaceAfterUnit, settings.font.size),
      line: lineSpacing.line,
      lineRule: lineSpacing.lineRule,
    },
    indent: { left: 720 },
    border: {
      left: { style: BorderStyle.SINGLE, size: 12, color: 'CCCCCC' },
    },
  });
}

// 解析表格 - 生成三线表格式
function parseTable(element: Element, settings: ExportSettings): Table {
  const rows: TableRow[] = [];
  const tableRows = element.querySelectorAll('tr');
  const totalRows = tableRows.length;

  tableRows.forEach((tr, rowIndex) => {
    const cells: TableCell[] = [];
    const tableCells = tr.querySelectorAll('th, td');
    const isFirstRow = rowIndex === 0;
    const isLastRow = rowIndex === totalRows - 1;
    const hasHeader = tr.querySelector('th') !== null;

    tableCells.forEach(cell => {
      cells.push(new TableCell({
        children: [new Paragraph({
          children: createTextRun(cell.textContent || '', settings, {
            bold: isFirstRow || hasHeader,
          }),
          alignment: AlignmentType.CENTER,
        })],
        borders: {
          // 三线表：顶部粗线、表头下方细线、底部粗线
          top: isFirstRow 
            ? { style: BorderStyle.SINGLE, size: 12, color: '000000' }
            : { style: BorderStyle.NIL },
          bottom: isFirstRow || isLastRow
            ? { style: BorderStyle.SINGLE, size: isLastRow ? 12 : 6, color: '000000' }
            : { style: BorderStyle.NIL },
          left: { style: BorderStyle.NIL },
          right: { style: BorderStyle.NIL },
        },
      }));
    });

    if (cells.length > 0) {
      rows.push(new TableRow({ children: cells }));
    }
  });

  return new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

// 解析图片
function parseImage(element: Element, settings: ExportSettings): Paragraph {
  const alt = element.getAttribute('alt') || '图片';
  const src = element.getAttribute('src') || '';

  // 对于 base64 图片，尝试嵌入
  if (src.startsWith('data:image')) {
    try {
      // 解析 MIME 类型 (data:image/jpeg;base64,...)
      const mimeMatch = src.match(/data:image\/([a-zA-Z]+);base64,/);
      const imageType = mimeMatch ? mimeMatch[1].toLowerCase() : 'png';
      
      // 支持的图片类型映射
      const typeMap: Record<string, string> = {
        'png': 'png',
        'jpeg': 'jpg',
        'jpg': 'jpg',
        'gif': 'gif',
        'bmp': 'bmp',
        'webp': 'webp',
      };
      
      const docxType = typeMap[imageType] || 'png';
      const base64Data = src.split(',')[1];
      const imageBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

      return new Paragraph({
        children: [
          new ImageRun({
            data: imageBuffer,
            transformation: {
              width: 400,
              height: 300,
            },
            type: docxType as any,
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { before: ptToTwip(12), after: ptToTwip(6) },
      });
    } catch (e) {
      // 如果嵌入失败，显示占位符
      return new Paragraph({
        children: createTextRun(`[图片: ${alt}]`, settings),
        alignment: AlignmentType.CENTER,
        spacing: { before: ptToTwip(12), after: ptToTwip(6) },
      });
    }
  }

  // 对于外部图片，显示占位符
  return new Paragraph({
    children: createTextRun(`[图片: ${alt}]`, settings),
    alignment: AlignmentType.CENTER,
    spacing: { before: ptToTwip(12), after: ptToTwip(6) },
  });
}

// 解析 figure 元素（带题注的图片）
function parseFigure(element: Element, settings: ExportSettings): Paragraph[] {
  const paragraphs: Paragraph[] = [];

  const img = element.querySelector('img');
  if (img) {
    paragraphs.push(parseImage(img, settings));
  }

  const caption = element.querySelector('figcaption');
  if (caption) {
    paragraphs.push(new Paragraph({
      children: createTextRun(caption.textContent || '', settings, {
        size: settings.font.size - 2,
        italics: true,
      }),
      alignment: AlignmentType.CENTER,
      spacing: { before: ptToTwip(6), after: ptToTwip(12) },
    }));
  }

  return paragraphs;
}

// 递归获取所有章节内容
function getAllChaptersContent(chapters: Chapter[]): Chapter[] {
  const result: Chapter[] = [];

  chapters.forEach(chapter => {
    result.push(chapter);
    if (chapter.children.length > 0) {
      result.push(...getAllChaptersContent(chapter.children));
    }
  });

  return result;
}

// 导出文章为 Word
export async function exportToWord(article: Article, settings: EditorSettings): Promise<Blob> {
  const allChapters = getAllChaptersContent(article.chapters);
  const exportSettings = settings.exportSettings;

  const children: (Paragraph | Table)[] = [];

  // 文章标题
  children.push(new Paragraph({
    children: createTextRun(article.title, exportSettings, {
      size: exportSettings.headings.h1.fontSize + 8,
      bold: true,
    }),
    heading: HeadingLevel.TITLE,
    alignment: AlignmentType.CENTER,
    spacing: { before: ptToTwip(24), after: ptToTwip(48) },
  }));

  // 各章节内容
  allChapters.forEach(chapter => {
    // 章节标题
    children.push(createHeading(chapter.title, chapter.level as 1 | 2 | 3, exportSettings));

    // 章节内容 - 使用 HTML 解析
    if (chapter.content) {
      const contentElements = parseHtmlToDocxElements(chapter.content, settings);
      children.push(...contentElements);
    }
  });

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: {
            top: cmToTwip(exportSettings.page.marginTop),
            right: cmToTwip(exportSettings.page.marginRight),
            bottom: cmToTwip(exportSettings.page.marginBottom),
            left: cmToTwip(exportSettings.page.marginLeft),
          },
        },
      },
      children,
    }],
  });

  return await Packer.toBlob(doc);
}

// 下载文件
export function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
