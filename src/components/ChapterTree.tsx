import { useState } from 'react';
import { ChevronRight, ChevronDown, FileText, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Chapter, ChapterLevel } from '@/types';

interface ChapterTreeProps {
  chapters: Chapter[];
  selectedChapterId: string | null;
  onSelectChapter: (chapter: Chapter) => void;
  onAddChapter: (title: string, level: ChapterLevel, parentId: string | null) => void;
  onDeleteChapter: (chapterId: string) => void;
}

interface ChapterNodeProps {
  chapter: Chapter;
  selectedChapterId: string | null;
  onSelectChapter: (chapter: Chapter) => void;
  onAddChapter: (title: string, level: ChapterLevel, parentId: string | null) => void;
  onDeleteChapter: (chapterId: string) => void;
  depth: number;
}

function ChapterNode({ chapter, selectedChapterId, onSelectChapter, onAddChapter, onDeleteChapter, depth }: ChapterNodeProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');

  const isSelected = chapter.id === selectedChapterId;
  const hasChildren = chapter.children.length > 0;

  // 子章节级别 = 当前章节级别 + 1，最大为 3
  const childLevel = Math.min(chapter.level + 1, 3) as ChapterLevel;
  // 如果已经是三级标题，不能再添加子章节
  const canAddChild = chapter.level < 3;

  const handleAdd = () => {
    if (newChapterTitle.trim()) {
      onAddChapter(newChapterTitle.trim(), childLevel, chapter.id);
      setNewChapterTitle('');
      setShowAddDialog(false);
      setIsExpanded(true);
    }
  };

  return (
    <div className="chapter-node">
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${isSelected ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
          }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => onSelectChapter(chapter)}
      >
        {hasChildren && (
          <button
            className="p-0.5 hover:bg-muted-foreground/20 rounded"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        )}
        {!hasChildren && <span className="w-5" />}

        <FileText className="w-4 h-4 text-muted-foreground" />
        <span className="flex-1 text-sm truncate">{chapter.title}</span>

        {canAddChild && (
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <button
                className="p-1 opacity-0 group-hover:opacity-100 hover:bg-muted-foreground/20 rounded"
                onClick={(e) => e.stopPropagation()}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>添加{childLevel === 2 ? '二' : '三'}级章节</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">章节标题</label>
                  <Input
                    value={newChapterTitle}
                    onChange={(e) => setNewChapterTitle(e.target.value)}
                    placeholder="输入章节标题"
                    onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                  />
                </div>
                <Button onClick={handleAdd} className="w-full">添加</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        <button
          className="p-1 opacity-0 group-hover:opacity-100 hover:bg-destructive/20 text-destructive rounded"
          onClick={(e) => {
            e.stopPropagation();
            onDeleteChapter(chapter.id);
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {isExpanded && chapter.children.length > 0 && (
        <div className="chapter-children">
          {chapter.children.map(child => (
            <ChapterNode
              key={child.id}
              chapter={child}
              selectedChapterId={selectedChapterId}
              onSelectChapter={onSelectChapter}
              onAddChapter={onAddChapter}
              onDeleteChapter={onDeleteChapter}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ChapterTree({ chapters, selectedChapterId, onSelectChapter, onAddChapter, onDeleteChapter }: ChapterTreeProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');

  const handleAdd = () => {
    if (newChapterTitle.trim()) {
      // 顶级章节始终是一级标题
      onAddChapter(newChapterTitle.trim(), 1, null);
      setNewChapterTitle('');
      setShowAddDialog(false);
    }
  };

  return (
    <div className="chapter-tree h-full flex flex-col">
      <div className="flex items-center justify-between p-3 border-b">
        <h3 className="font-semibold text-sm">章节结构</h3>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Plus className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>添加一级章节</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-sm font-medium mb-2 block">章节标题</label>
                <Input
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  placeholder="输入章节标题"
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                />
              </div>
              <Button onClick={handleAdd} className="w-full">添加</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 overflow-auto p-2 space-y-1">
        {chapters.length === 0 ? (
          <div className="text-center text-muted-foreground py-8 text-sm">
            暂无章节，点击 + 添加
          </div>
        ) : (
          chapters.map(chapter => (
            <div key={chapter.id} className="group">
              <ChapterNode
                chapter={chapter}
                selectedChapterId={selectedChapterId}
                onSelectChapter={onSelectChapter}
                onAddChapter={onAddChapter}
                onDeleteChapter={onDeleteChapter}
                depth={0}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
