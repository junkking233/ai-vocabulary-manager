import { marked } from 'marked';
import type { AIVocabulary, EditorSettings, Chapter, ChapterLevel } from '@/types';

// 配置 marked
marked.setOptions({
  breaks: true,
  gfm: true,
});

// 高亮 AI 词汇
export function highlightAIVocabularies(html: string, vocabularies: AIVocabulary[]): string {
  let result = html;
  vocabularies.forEach(({ word, color }) => {
    const regex = new RegExp(`(${word})`, 'gi');
    result = result.replace(regex, `<span class="ai-highlight" style="background-color: ${color}30; color: ${color}; padding: 2px 4px; border-radius: 3px; font-weight: 500;">$1</span>`);
  });
  return result;
}

// 生成标题样式 CSS
export function generateHeadingStyles(settings: EditorSettings): string {
  const { h1, h2, h3 } = settings.headingStyles;
  return `
    .preview-content h1 {
      font-size: ${h1.fontSize};
      font-weight: ${h1.fontWeight};
      color: ${h1.color};
      margin-top: ${h1.marginTop};
      margin-bottom: ${h1.marginBottom};
      line-height: 1.3;
    }
    .preview-content h2 {
      font-size: ${h2.fontSize};
      font-weight: ${h2.fontWeight};
      color: ${h2.color};
      margin-top: ${h2.marginTop};
      margin-bottom: ${h2.marginBottom};
      line-height: 1.4;
    }
    .preview-content h3 {
      font-size: ${h3.fontSize};
      font-weight: ${h3.fontWeight};
      color: ${h3.color};
      margin-top: ${h3.marginTop};
      margin-bottom: ${h3.marginBottom};
      line-height: 1.4;
    }
  `;
}

// 渲染 Markdown 为 HTML
export function renderMarkdown(content: string, settings: EditorSettings): string {
  if (!content) return '';
  
  // 使用 marked 渲染
  const html = marked.parse(content) as string;
  
  // 高亮 AI 词汇
  return highlightAIVocabularies(html, settings.aiVocabularies);
}

// 解析 Markdown 中的标题
export function parseHeadings(content: string): Array<{ level: number; text: string }> {
  const headings: Array<{ level: number; text: string }> = [];
  const lines = content.split('\n');
  
  lines.forEach(line => {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
      });
    }
  });
  
  return headings;
}

// 解析 Markdown 文件为章节结构
export function parseMarkdownToChapters(content: string): { title: string; chapters: Chapter[] } {
  const lines = content.split('\n');
  let title = '导入的文章';
  const chapters: Chapter[] = [];
  const chapterStack: Chapter[] = [];
  
  // 获取第一行作为标题（如果它不是 # 开头）
  let startIndex = 0;
  if (lines.length > 0 && !lines[0].startsWith('#')) {
    title = lines[0].trim() || '导入的文章';
    startIndex = 1;
  }
  
  let currentContent: string[] = [];
  let lastLineWasHeading = false;
  
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    
    if (headingMatch) {
      // 保存之前章节的内容
      if (chapterStack.length > 0 && currentContent.length > 0 && !lastLineWasHeading) {
        const lastChapter = chapterStack[chapterStack.length - 1];
        lastChapter.content = currentContent.join('\n').trim();
      }
      
      const level = headingMatch[1].length as ChapterLevel;
      const headingText = headingMatch[2].trim();
      
      const newChapter: Chapter = {
        id: `chapter-${Date.now()}-${i}`,
        title: headingText,
        level,
        content: '',
        children: [],
        parentId: null,
        order: chapters.length,
      };
      
      // 根据层级处理章节关系
      if (level === 1) {
        // 一级标题，直接添加到根
        chapters.push(newChapter);
        chapterStack.length = 0;
        chapterStack.push(newChapter);
      } else if (level === 2) {
        // 二级标题，找到最近的一级标题作为父级
        const parentChapter = chapterStack.find(c => c.level === 1);
        if (parentChapter) {
          newChapter.parentId = parentChapter.id;
          parentChapter.children.push(newChapter);
          // 移除二级及以下的章节
          while (chapterStack.length > 1 && chapterStack[chapterStack.length - 1].level >= 2) {
            chapterStack.pop();
          }
          chapterStack.push(newChapter);
        } else {
          // 没有一级标题，直接添加到根
          chapters.push(newChapter);
          chapterStack.push(newChapter);
        }
      } else if (level === 3) {
        // 三级标题，找到最近的二级标题作为父级
        const parentChapter = chapterStack.find(c => c.level === 2) || chapterStack.find(c => c.level === 1);
        if (parentChapter) {
          newChapter.parentId = parentChapter.id;
          parentChapter.children.push(newChapter);
          chapterStack.push(newChapter);
        } else {
          // 没有父级，直接添加到根
          chapters.push(newChapter);
          chapterStack.push(newChapter);
        }
      }
      
      currentContent = [];
      lastLineWasHeading = true;
    } else {
      currentContent.push(line);
      lastLineWasHeading = false;
    }
  }
  
  // 保存最后一个章节的内容
  if (chapterStack.length > 0 && currentContent.length > 0) {
    const lastChapter = chapterStack[chapterStack.length - 1];
    if (!lastChapter.content) {
      lastChapter.content = currentContent.join('\n').trim();
    }
  }
  
  return { title, chapters };
}

// 插入图片 Markdown
export function insertImageMarkdown(content: string, imageSrc: string, caption: string, cursorPosition: number): string {
  const imageMarkdown = `\n\n![${caption}](${imageSrc})\n*${caption}*\n\n`;
  return content.slice(0, cursorPosition) + imageMarkdown + content.slice(cursorPosition);
}

// 插入表格 Markdown（三线表格式）
export function insertTableMarkdown(
  content: string, 
  rows: number, 
  cols: number, 
  caption: string, 
  cursorPosition: number
): string {
  // 生成表头
  const headers = Array(cols).fill('表头').map((h, i) => `${h}${i + 1}`);
  const headerRow = `| ${headers.join(' | ')} |`;
  
  // 生成对齐行（三线表）
  const alignRow = `| ${Array(cols).fill('---').join(' | ')} |`;
  
  // 生成数据行
  const dataRows = Array(rows - 1).fill(null).map(() => 
    `| ${Array(cols).fill('').map((_, i) => `数据${i + 1}`).join(' | ')} |`
  );
  
  const tableMarkdown = `\n\n${headerRow}\n${alignRow}\n${dataRows.join('\n')}\n\n*${caption}*\n\n`;
  
  return content.slice(0, cursorPosition) + tableMarkdown + content.slice(cursorPosition);
}

// 生成表格数据模板
export function generateTableTemplate(rows: number, cols: number): string[][] {
  const data: string[][] = [];
  
  // 表头
  const headers = Array(cols).fill('').map((_, i) => `列${i + 1}`);
  data.push(headers);
  
  // 数据行
  for (let i = 0; i < rows - 1; i++) {
    const row = Array(cols).fill('').map((_, j) => `数据${i + 1}-${j + 1}`);
    data.push(row);
  }
  
  return data;
}

// 递归查找章节
export function findChapterRecursive(chapters: Chapter[], chapterId: string): Chapter | null {
  for (const chapter of chapters) {
    if (chapter.id === chapterId) {
      return chapter;
    }
    if (chapter.children.length > 0) {
      const found = findChapterRecursive(chapter.children, chapterId);
      if (found) return found;
    }
  }
  return null;
}
