import { useState, useEffect, useCallback } from 'react';
import LZString from 'lz-string';
import type { Article, EditorSettings, StorageData, Chapter } from '@/types';

const STORAGE_KEY = 'article-editor-data';

const defaultSettings: EditorSettings = {
  headingStyles: {
    h1: { fontSize: '2rem', fontWeight: '700', color: '#1a1a1a', marginTop: '2rem', marginBottom: '1rem' },
    h2: { fontSize: '1.5rem', fontWeight: '600', color: '#2a2a2a', marginTop: '1.5rem', marginBottom: '0.75rem' },
    h3: { fontSize: '1.25rem', fontWeight: '600', color: '#3a3a3a', marginTop: '1rem', marginBottom: '0.5rem' },
  },
  aiVocabularies: [
    { id: '1', word: '人工智能', color: '#ff6b6b' },
    { id: '2', word: '机器学习', color: '#4ecdc4' },
    { id: '3', word: '深度学习', color: '#45b7d1' },
    { id: '4', word: '神经网络', color: '#96ceb4' },
    { id: '5', word: '大模型', color: '#feca57' },
    { id: '6', word: 'LLM', color: '#ff9ff3' },
    { id: '7', word: 'GPT', color: '#54a0ff' },
    { id: '8', word: 'Transformer', color: '#5f27cd' },
  ],
  captionFormat: 'sequential',
  imageCounter: 0,
  tableCounter: 0,
  exportSettings: {
    font: {
      name: '宋体',
      westernName: 'Times New Roman',
      size: 12,
      color: '#000000',
    },
    paragraph: {
      firstLineIndent: 2,
      spaceBefore: 0,
      spaceBeforeUnit: 'pt',
      spaceAfter: 0,
      spaceAfterUnit: 'pt',
      alignment: 'both',
      lineSpacingType: 'exact',
      lineSpacingValue: 20,
    },
    page: {
      marginTop: 2.54,
      marginBottom: 2.54,
      marginLeft: 3.17,
      marginRight: 3.17,
    },
    headings: {
      h1: { fontSize: 22, fontName: '黑体', fontWesternName: 'Arial', bold: true, color: '#000000', alignment: 'left', spaceBefore: 12, spaceAfter: 6 },
      h2: { fontSize: 16, fontName: '黑体', fontWesternName: 'Arial', bold: true, color: '#000000', alignment: 'left', spaceBefore: 12, spaceAfter: 6 },
      h3: { fontSize: 14, fontName: '黑体', fontWesternName: 'Arial', bold: true, color: '#000000', alignment: 'left', spaceBefore: 12, spaceAfter: 6 },
    },
  },
};

const defaultData: StorageData = {
  articles: [],
  currentArticleId: null,
  settings: defaultSettings,
};

export function useStorage() {
  const [data, setData] = useState<StorageData>(defaultData);
  const [isLoaded, setIsLoaded] = useState(false);

  // 从 localStorage 加载数据
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        // 尝试解压数据
        let jsonStr = stored;
        if (stored.startsWith('compressed:')) {
          jsonStr = LZString.decompressFromUTF16(stored.slice(11));
        }
        const parsed = JSON.parse(jsonStr);
        // 深层合并 settings，确保新增的字段使用默认值
        const mergedSettings = {
          ...defaultSettings,
          ...parsed.settings,
          exportSettings: {
            ...defaultSettings.exportSettings,
            ...(parsed.settings?.exportSettings || {}),
            font: {
              ...defaultSettings.exportSettings.font,
              ...(parsed.settings?.exportSettings?.font || {}),
            },
            paragraph: {
              ...defaultSettings.exportSettings.paragraph,
              ...(parsed.settings?.exportSettings?.paragraph || {}),
            },
            page: {
              ...defaultSettings.exportSettings.page,
              ...(parsed.settings?.exportSettings?.page || {}),
            },
            headings: {
              ...defaultSettings.exportSettings.headings,
              ...(parsed.settings?.exportSettings?.headings || {}),
            },
          },
        };
        setData({
          ...defaultData,
          ...parsed,
          settings: mergedSettings,
        });
      } catch (e) {
        console.error('Failed to parse storage data:', e);
      }
    }
    setIsLoaded(true);
  }, []);

  // 保存到 localStorage（带压缩和错误处理）
  const saveToStorage = useCallback((newData: StorageData): boolean => {
    try {
      const jsonStr = JSON.stringify(newData);
      // 使用 LZString 压缩数据
      const compressed = LZString.compressToUTF16(jsonStr);
      const finalData = 'compressed:' + compressed;
      
      // 检查大小（localStorage 通常限制 5-10MB）
      const sizeInMB = (finalData.length * 2) / (1024 * 1024);
      if (sizeInMB > 4.5) {
        console.warn(`Data size (${sizeInMB.toFixed(2)}MB) approaching localStorage limit`);
      }
      
      localStorage.setItem(STORAGE_KEY, finalData);
      setData(newData);
      return true;
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        alert('存储空间不足！\n\n建议：\n1. 删除一些旧文章\n2. 减少文章中的图片数量\n3. 使用更小尺寸的图片');
      }
      return false;
    }
  }, []);

  // 创建新文章
  const createArticle = useCallback((title: string) => {
    const newArticle: Article = {
      id: Date.now().toString(),
      title,
      chapters: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const newData = {
      ...data,
      articles: [...data.articles, newArticle],
      currentArticleId: newArticle.id,
    };
    saveToStorage(newData);
    return newArticle;
  }, [data, saveToStorage]);

  // 删除文章
  const deleteArticle = useCallback((id: string) => {
    const newData = {
      ...data,
      articles: data.articles.filter(a => a.id !== id),
      currentArticleId: data.currentArticleId === id ? null : data.currentArticleId,
    };
    saveToStorage(newData);
  }, [data, saveToStorage]);

  // 设置当前文章
  const setCurrentArticle = useCallback((id: string | null) => {
    const newData = { ...data, currentArticleId: id };
    saveToStorage(newData);
  }, [data, saveToStorage]);

  // 更新文章
  const updateArticle = useCallback((article: Article) => {
    const newData = {
      ...data,
      articles: data.articles.map(a => a.id === article.id ? { ...article, updatedAt: Date.now() } : a),
    };
    saveToStorage(newData);
  }, [data, saveToStorage]);

  // 添加章节
  const addChapter = useCallback((articleId: string, title: string, level: 1 | 2 | 3, parentId: string | null = null) => {
    const article = data.articles.find(a => a.id === articleId);
    if (!article) return;

    const newChapter: Chapter = {
      id: Date.now().toString(),
      title,
      level,
      content: '',
      children: [],
      parentId,
      order: 0, // Will be set correctly below
    };

    // 递归查找并添加子章节到父节点
    const addToParentRecursive = (chapters: Chapter[]): Chapter[] => {
      return chapters.map(c => {
        if (c.id === parentId) {
          // 设置正确的顺序
          newChapter.order = c.children.length;
          return { ...c, children: [...c.children, newChapter] };
        }
        if (c.children.length > 0) {
          return { ...c, children: addToParentRecursive(c.children) };
        }
        return c;
      });
    };

    let newChapters: Chapter[];
    if (parentId) {
      newChapters = addToParentRecursive(article.chapters);
    } else {
      newChapter.order = article.chapters.length;
      newChapters = [...article.chapters, newChapter];
    }

    updateArticle({ ...article, chapters: newChapters });
    return newChapter;
  }, [data.articles, updateArticle]);

  // 更新章节内容
  // persist: 是否保存到 localStorage（导出时设为 false 避免配额超限）
  const updateChapterContent = useCallback((articleId: string, chapterId: string, content: string, persist: boolean = true) => {
    const article = data.articles.find(a => a.id === articleId);
    if (!article) return;

    const updateChapterRecursive = (chapters: Chapter[]): Chapter[] => {
      return chapters.map(c => {
        if (c.id === chapterId) {
          return { ...c, content };
        }
        if (c.children.length > 0) {
          return { ...c, children: updateChapterRecursive(c.children) };
        }
        return c;
      });
    };

    const updatedArticle = { ...article, chapters: updateChapterRecursive(article.chapters) };
    
    if (persist) {
      updateArticle(updatedArticle);
    } else {
      // 只在内存中更新，不保存到 localStorage
      const newData = {
        ...data,
        articles: data.articles.map(a => a.id === updatedArticle.id ? updatedArticle : a),
      };
      setData(newData);
    }
  }, [data, data.articles, updateArticle]);

  // 更新设置
  const updateSettings = useCallback((settings: Partial<EditorSettings>) => {
    const newData = {
      ...data,
      settings: { ...data.settings, ...settings },
    };
    saveToStorage(newData);
  }, [data, saveToStorage]);

  // 导入文章（从 Markdown）
  const importArticle = useCallback((title: string, chapters: Chapter[]) => {
    const newArticle: Article = {
      id: Date.now().toString(),
      title,
      chapters,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const newData = {
      ...data,
      articles: [...data.articles, newArticle],
      currentArticleId: newArticle.id,
    };
    saveToStorage(newData);
    return newArticle;
  }, [data, saveToStorage]);

  // 获取当前文章
  const currentArticle = data.articles.find(a => a.id === data.currentArticleId) || null;

  return {
    data,
    isLoaded,
    currentArticle,
    createArticle,
    deleteArticle,
    setCurrentArticle,
    updateArticle,
    addChapter,
    updateChapterContent,
    updateSettings,
    importArticle,
  };
}
