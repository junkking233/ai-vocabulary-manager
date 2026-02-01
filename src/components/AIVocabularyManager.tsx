import { useState } from 'react';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { AIVocabulary } from '@/types';

interface AIVocabularyManagerProps {
  vocabularies: AIVocabulary[];
  onUpdate: (vocabularies: AIVocabulary[]) => void;
}

export function AIVocabularyManager({ vocabularies, onUpdate }: AIVocabularyManagerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newColor, setNewColor] = useState('#ff6b6b');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWord, setEditWord] = useState('');
  const [editColor, setEditColor] = useState('');

  const handleAdd = () => {
    if (newWord.trim()) {
      const newVocabulary: AIVocabulary = {
        id: Date.now().toString(),
        word: newWord.trim(),
        color: newColor,
      };
      onUpdate([...vocabularies, newVocabulary]);
      setNewWord('');
      setNewColor('#ff6b6b');
    }
  };

  const handleDelete = (id: string) => {
    onUpdate(vocabularies.filter(v => v.id !== id));
  };

  const handleEdit = (vocabulary: AIVocabulary) => {
    setEditingId(vocabulary.id);
    setEditWord(vocabulary.word);
    setEditColor(vocabulary.color);
  };

  const handleSaveEdit = () => {
    if (editingId && editWord.trim()) {
      onUpdate(vocabularies.map(v =>
        v.id === editingId
          ? { ...v, word: editWord.trim(), color: editColor }
          : v
      ));
      setEditingId(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditWord('');
    setEditColor('');
  };

  const presetColors = [
    '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57',
    '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43',
    '#10ac84', '#ee5a6f', '#c44569', '#f8b500', '#6c5ce7',
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <span className="w-2 h-2 rounded-full bg-gradient-to-r from-red-400 to-blue-400" />
          AI 词汇
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>高亮词汇管理</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {/* 添加新词汇 */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-3">
            <h4 className="font-medium text-sm">添加新词汇</h4>
            <div className="flex gap-2">
              <Input
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="输入词汇"
                className="flex-1"
              />
              <div className="flex gap-1">
                {presetColors.slice(0, 5).map(color => (
                  <button
                    key={color}
                    className={`w-6 h-6 rounded-full border-2 transition-all ${newColor === color ? 'border-gray-800 scale-110' : 'border-transparent'
                      }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewColor(color)}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-1 flex-wrap">
              {presetColors.slice(5).map(color => (
                <button
                  key={color}
                  className={`w-5 h-5 rounded-full border-2 transition-all ${newColor === color ? 'border-gray-800 scale-110' : 'border-transparent'
                    }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setNewColor(color)}
                />
              ))}
            </div>
            <Button onClick={handleAdd} className="w-full" size="sm">
              <Plus className="w-4 h-4 mr-1" />
              添加词汇
            </Button>
          </div>

          {/* 词汇列表 */}
          <div>
            <h4 className="font-medium text-sm mb-3">已添加词汇 ({vocabularies.length})</h4>
            <div className="space-y-2">
              {vocabularies.map(vocabulary => (
                <div
                  key={vocabulary.id}
                  className="flex items-center gap-2 p-2 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  {editingId === vocabulary.id ? (
                    <>
                      <Input
                        value={editWord}
                        onChange={(e) => setEditWord(e.target.value)}
                        className="flex-1 h-8"
                        autoFocus
                      />
                      <div className="flex gap-1">
                        {presetColors.slice(0, 8).map(color => (
                          <button
                            key={color}
                            className={`w-5 h-5 rounded-full border-2 transition-all ${editColor === color ? 'border-gray-800' : 'border-transparent'
                              }`}
                            style={{ backgroundColor: color }}
                            onClick={() => setEditColor(color)}
                          />
                        ))}
                      </div>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleSaveEdit}>
                        <Check className="w-4 h-4 text-green-500" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleCancelEdit}>
                        <X className="w-4 h-4 text-red-500" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: vocabulary.color }}
                      />
                      <span
                        className="flex-1 text-sm px-2 py-1 rounded"
                        style={{
                          backgroundColor: `${vocabulary.color}20`,
                          color: vocabulary.color,
                        }}
                      >
                        {vocabulary.word}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100"
                        onClick={() => handleEdit(vocabulary)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(vocabulary.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              ))}
            </div>

            {vocabularies.length === 0 && (
              <div className="text-center text-muted-foreground py-8 text-sm">
                暂无 AI 词汇，请添加
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
