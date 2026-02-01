import { useState, useEffect, useCallback, useMemo } from 'react';
import { FileText, Plus, Trash2, Download, BookOpen, ChevronLeft, ChevronRight, Upload, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast, Toaster } from 'sonner';
import { useStorage } from '@/hooks/useStorage';
import { ChapterTree } from '@/components/ChapterTree';
import { TiptapEditor } from '@/components/TiptapEditor';
import { AIVocabularyManager } from '@/components/AIVocabularyManager';
import { ExportSettingsDialog } from '@/components/ExportSettingsDialog';
import { exportToWord, downloadFile } from '@/lib/export';
import { parseMarkdownToChapters, findChapterRecursive } from '@/lib/markdown';
import type { Article, Chapter, ChapterLevel } from '@/types';
import './App.css';

function App() {
  const {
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
  } = useStorage();

  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [newArticleTitle, setNewArticleTitle] = useState('');
  const [showNewArticleDialog, setShowNewArticleDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importContent, setImportContent] = useState('');
  const [showSidebar, setShowSidebar] = useState(true);
  const [currentContent, setCurrentContent] = useState('');

  // 获取当前选中的章节 - 递归查找
  const selectedChapter = useCallback(() => {
    if (!currentArticle || !selectedChapterId) return null;
    return findChapterRecursive(currentArticle.chapters, selectedChapterId);
  }, [currentArticle, selectedChapterId]);

  // 当选择章节时，加载其内容
  useEffect(() => {
    const chapter = selectedChapter();
    if (chapter) {
      setCurrentContent(chapter.content);
    } else {
      setCurrentContent('');
    }
  }, [selectedChapterId, selectedChapter]);

  // 处理创建文章
  const handleCreateArticle = () => {
    if (newArticleTitle.trim()) {
      createArticle(newArticleTitle.trim());
      setNewArticleTitle('');
      setShowNewArticleDialog(false);
      toast.success('文章创建成功');
    }
  };

  // 处理导入 Markdown
  const handleImportMarkdown = () => {
    if (!importContent.trim()) {
      toast.error('请输入 Markdown 内容');
      return;
    }

    const { title, chapters } = parseMarkdownToChapters(importContent);

    if (chapters.length === 0) {
      toast.error('未检测到章节结构，请确保包含 # ## 或 ### 标题');
      return;
    }

    importArticle(title, chapters);
    setImportContent('');
    setShowImportDialog(false);
    toast.success(`成功导入 "${title}"，共 ${chapters.length} 个章节`);
  };

  // 处理文件上传
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportContent(content);
      toast.success('文件已读取，点击导入即可');
    };
    reader.readAsText(file);
  };

  // 处理删除文章
  const handleDeleteArticle = (id: string) => {
    deleteArticle(id);
    setSelectedChapterId(null);
    toast.success('文章已删除');
  };

  // 处理选择文章
  const handleSelectArticle = (id: string) => {
    setCurrentArticle(id);
    setSelectedChapterId(null);
    setCurrentContent('');
  };

  // 处理添加章节
  const handleAddChapter = (title: string, level: ChapterLevel, parentId: string | null) => {
    if (currentArticle) {
      const chapter = addChapter(currentArticle.id, title, level, parentId);
      if (chapter) {
        toast.success('章节添加成功');
      }
    }
  };

  // 处理删除章节
  const handleDeleteChapter = (chapterId: string) => {
    if (!currentArticle) return;

    const deleteChapterRecursive = (chapters: Chapter[]): Chapter[] => {
      return chapters.filter(c => {
        if (c.id === chapterId) return false;
        if (c.children.length > 0) {
          c.children = deleteChapterRecursive(c.children);
        }
        return true;
      });
    };

    const newChapters = deleteChapterRecursive(currentArticle.chapters);
    updateArticle({ ...currentArticle, chapters: newChapters });

    if (selectedChapterId === chapterId) {
      setSelectedChapterId(null);
      setCurrentContent('');
    }

    toast.success('章节已删除');
  };

  // 处理选择章节
  const handleSelectChapter = (chapter: Chapter) => {
    // 保存当前章节的内容
    const currentSelected = selectedChapter();
    if (currentSelected && currentArticle && currentSelected.content !== currentContent) {
      updateChapterContent(currentArticle.id, currentSelected.id, currentContent);
    }

    setSelectedChapterId(chapter.id);
    setCurrentContent(chapter.content);
  };

  // 处理保存当前章节
  const handleSaveChapter = () => {
    const chapter = selectedChapter();
    if (currentArticle && chapter) {
      updateChapterContent(currentArticle.id, chapter.id, currentContent);
      toast.success('内容已保存');
    }
  };

  // 处理导出 Word
  const handleExportWord = async () => {
    if (!currentArticle) {
      toast.error('请先选择文章');
      return;
    }

    try {
      // 创建更新后的文章数据（不保存到 localStorage，避免配额超限）
      const chapter = selectedChapter();
      
      const updateChapterContentRecursive = (chapters: Chapter[]): Chapter[] => {
        return chapters.map(c => {
          if (c.id === selectedChapterId) {
            return { ...c, content: currentContent };
          }
          if (c.children.length > 0) {
            return { ...c, children: updateChapterContentRecursive(c.children) };
          }
          return c;
        });
      };

      const updatedArticle: Article = chapter 
        ? { ...currentArticle, chapters: updateChapterContentRecursive(currentArticle.chapters) }
        : currentArticle;

      const blob = await exportToWord(updatedArticle, data.settings);
      downloadFile(blob, `${currentArticle.title}.docx`);
      toast.success('导出成功');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('导出失败');
    }
  };

  // 处理更新 AI 词汇
  const handleUpdateAIVocabularies = (vocabularies: { id: string; word: string; color: string }[]) => {
    updateSettings({ aiVocabularies: vocabularies });
    toast.success('AI 词汇已更新');
  };

  // 计算文章总字数（必须在所有条件返回之前调用）
  const totalWordCount = useMemo(() => {
    if (!currentArticle) return 0;
    const calculateChapterWords = (chapters: Chapter[]): number => {
      return chapters.reduce((total, chapter) => {
        const text = chapter.content.replace(/<[^>]*>/g, '');
        const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
        const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
        return total + chineseChars + englishWords + calculateChapterWords(chapter.children);
      }, 0);
    };
    return calculateChapterWords(currentArticle.chapters);
  }, [currentArticle]);

  // 获取当前选中的章节
  const currentSelectedChapter = selectedChapter();

  // 数据加载中显示加载动画
  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="app h-screen flex flex-col bg-background">
      <Toaster position="top-center" />

      {/* 顶部导航栏 */}
      <header className="app-header flex items-center justify-between px-4 py-3 border-b bg-card">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">文章编辑器</h1>
          </div>

          {currentArticle && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span className="font-medium text-foreground">{currentArticle.title}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground ml-2" />
              <span className="flex items-center gap-1 text-xs" title="总字数">
                <Type className="w-3.5 h-3.5" />
                {totalWordCount.toLocaleString()} 字
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* 导入 Markdown 按钮 */}
          <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Upload className="w-4 h-4" />
                导入 Markdown
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-auto">
              <DialogHeader>
                <DialogTitle>导入 Markdown 文件</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">上传文件或粘贴内容</label>
                  <div className="flex gap-2 mb-3">
                    <Input
                      type="file"
                      accept=".md,.markdown,.txt"
                      onChange={handleFileUpload}
                      className="flex-1"
                    />
                  </div>
                  <textarea
                    value={importContent}
                    onChange={(e) => setImportContent(e.target.value)}
                    placeholder="在此粘贴 Markdown 内容，或上传文件...&#10;&#10;系统会自动识别 # ## ### 标题作为章节结构"
                    className="w-full h-64 p-3 border rounded-md font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>提示：</p>
                  <ul className="list-disc list-inside mt-1 space-y-1">
                    <li># 标题会被识别为一级章节</li>
                    <li>## 标题会被识别为二级章节</li>
                    <li>### 标题会被识别为三级章节</li>
                    <li>第一个非标题行会作为文章标题</li>
                  </ul>
                </div>
                <Button onClick={handleImportMarkdown} className="w-full" disabled={!importContent.trim()}>
                  导入文章
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {currentArticle && (
            <>
              <AIVocabularyManager
                vocabularies={data.settings.aiVocabularies}
                onUpdate={handleUpdateAIVocabularies}
              />
              <ExportSettingsDialog
                settings={data.settings.exportSettings}
                onSettingsChange={(exportSettings) => updateSettings({ exportSettings })}
              />
              <Button variant="outline" size="sm" onClick={handleExportWord} className="gap-2">
                <Download className="w-4 h-4" />
                导出 Word
              </Button>
            </>
          )}
        </div>
      </header>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧边栏 - 文章列表和章节树 */}
        {showSidebar && (
          <aside className="w-64 border-r bg-card flex flex-col">
            {/* 文章列表 */}
            <div className="p-3 border-b">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">我的文章</h3>
                <Dialog open={showNewArticleDialog} onOpenChange={setShowNewArticleDialog}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[400px]">
                    <DialogHeader>
                      <DialogTitle>创建新文章</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">文章标题</label>
                        <Input
                          value={newArticleTitle}
                          onChange={(e) => setNewArticleTitle(e.target.value)}
                          placeholder="输入文章标题"
                          onKeyDown={(e) => e.key === 'Enter' && handleCreateArticle()}
                        />
                      </div>
                      <Button onClick={handleCreateArticle} className="w-full">创建</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-1">
                {data.articles.map(article => (
                  <div
                    key={article.id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${currentArticle?.id === article.id
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-muted'
                      }`}
                    onClick={() => handleSelectArticle(article.id)}
                  >
                    <FileText className="w-4 h-4 flex-shrink-0" />
                    <span className="flex-1 text-sm truncate">{article.title}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteArticle(article.id);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}

                {data.articles.length === 0 && (
                  <div className="text-center text-muted-foreground py-4 text-sm">
                    暂无文章，点击 + 创建或导入 Markdown
                  </div>
                )}
              </div>
            </div>

            {/* 章节树 */}
            {currentArticle && (
              <div className="flex-1 overflow-hidden">
                <ChapterTree
                  chapters={currentArticle.chapters}
                  selectedChapterId={selectedChapterId}
                  onSelectChapter={handleSelectChapter}
                  onAddChapter={handleAddChapter}
                  onDeleteChapter={handleDeleteChapter}
                />
              </div>
            )}
          </aside>
        )}

        {/* 侧边栏切换按钮 */}
        <button
          className="w-6 h-full border-r bg-muted/30 hover:bg-muted/50 flex items-center justify-center transition-colors"
          onClick={() => setShowSidebar(!showSidebar)}
        >
          {showSidebar ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {/* 编辑区 */}
        <main className="flex-1 flex overflow-hidden p-2 gap-2">
          {currentArticle && currentSelectedChapter ? (
            /* Tiptap 编辑器 */
            <div className="flex-1 min-w-0">
              <TiptapEditor
                content={currentContent}
                onChange={setCurrentContent}
                onSave={handleSaveChapter}
                settings={data.settings}
                onSettingsChange={updateSettings}
              />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center bg-white rounded-2xl p-12 shadow-lg max-w-md">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-blue-50 rounded-full flex items-center justify-center">
                  <BookOpen className="w-10 h-10 text-blue-500 opacity-80" />
                </div>
                <p className="text-xl font-semibold text-gray-700 mb-2">
                  {!currentArticle
                    ? '请选择或创建一篇文章'
                    : '请选择一个章节开始编辑'}
                </p>
                <p className="text-gray-400">
                  {!currentArticle
                    ? '从左侧选择现有文章，或点击 + 创建新文章'
                    : '点击左侧章节结构中的任意章节'}
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
