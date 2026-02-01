// 文章编辑器类型定义

// 章节级别
export type ChapterLevel = 1 | 2 | 3;

// 章节节点
export interface Chapter {
  id: string;
  title: string;
  level: ChapterLevel;
  content: string;
  children: Chapter[];
  parentId: string | null;
  order: number;
}

// 文章
export interface Article {
  id: string;
  title: string;
  chapters: Chapter[];
  createdAt: number;
  updatedAt: number;
}

// AI 词汇
export interface AIVocabulary {
  id: string;
  word: string;
  color: string; // 高亮颜色
}

// 导出标题样式
export interface ExportHeadingStyle {
  fontSize: number;       // 字号（磅）
  fontName: string;       // 中文字体
  fontWesternName: string; // 西文字体
  bold: boolean;          // 是否加粗
  color: string;          // 颜色
  alignment: 'left' | 'center' | 'right' | 'justify' | 'both';  // 对齐方式
  spaceBefore: number;    // 段前间距（磅）
  spaceAfter: number;     // 段后间距（磅）
}

// 导出设置（段落和字体）
export interface ExportSettings {
  // 中文字体设置
  font: {
    name: string;              // 中文字体名称（如：宋体）
    westernName: string;       // 西文字体名称（如：Times New Roman）
    size: number;              // 字号（磅）
    color: string;             // 字体颜色
  };
  // 段落设置
  paragraph: {
    firstLineIndent: number;   // 首行缩进（字符）
    spaceBefore: number;       // 段前间距
    spaceBeforeUnit: 'pt' | 'line';  // 段前单位：磅/行
    spaceAfter: number;        // 段后间距
    spaceAfterUnit: 'pt' | 'line';   // 段后单位：磅/行
    alignment: 'left' | 'center' | 'right' | 'justify' | 'both';  // 对齐方式
    lineSpacingType: 'auto' | 'single' | 'oneHalf' | 'double' | 'atLeast' | 'exact';  // 行距类型
    lineSpacingValue: number;  // 行距设置值
  };
  // 页面设置
  page: {
    marginTop: number;         // 上边距（厘米）
    marginBottom: number;      // 下边距（厘米）
    marginLeft: number;        // 左边距（厘米）
    marginRight: number;       // 右边距（厘米）
  };
  // 标题设置
  headings: {
    h1: ExportHeadingStyle;
    h2: ExportHeadingStyle;
    h3: ExportHeadingStyle;
  };
}

// 编辑器设置
export interface EditorSettings {
  // 标题样式
  headingStyles: {
    h1: HeadingStyle;
    h2: HeadingStyle;
    h3: HeadingStyle;
  };
  // AI 词汇列表
  aiVocabularies: AIVocabulary[];
  // 题注格式: 'chapter' | 'sequential'
  captionFormat: 'chapter' | 'sequential';
  // 图片计数器
  imageCounter: number;
  // 表格计数器
  tableCounter: number;
  // 导出设置
  exportSettings: ExportSettings;
}

// 标题样式
export interface HeadingStyle {
  fontSize: string;
  fontWeight: string;
  color: string;
  marginTop: string;
  marginBottom: string;
}

// 图片数据
export interface ImageData {
  id: string;
  src: string;
  caption: string;
  chapterId: string;
}

// 表格数据
export interface TableData {
  id: string;
  rows: number;
  cols: number;
  data: string[][];
  caption: string;
  chapterId: string;
}

// 存储数据
export interface StorageData {
  articles: Article[];
  currentArticleId: string | null;
  settings: EditorSettings;
}
