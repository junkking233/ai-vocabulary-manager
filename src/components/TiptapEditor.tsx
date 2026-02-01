import { useEditor, EditorContent, TiptapBubbleMenu as BubbleMenu, TiptapFloatingMenu as FloatingMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { useCallback, useRef, useState, useEffect } from 'react';
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Image as ImageIcon,
  Table as TableIcon,
  Plus,
  Trash2,
  Rows3,
  Columns3,
  Highlighter,
  FileSpreadsheet,
  Eraser,
  Upload,
  Link,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { EditorSettings } from '@/types';

interface TiptapEditorProps {
  content: string;
  onChange: (content: string) => void;
  onSave: () => void;
  settings: EditorSettings;
  onSettingsChange: (settings: Partial<EditorSettings>) => void;
}

export function TiptapEditor({
  content,
  onChange,
  onSave,
  settings,
  onSettingsChange,
}: TiptapEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableCounter, setTableCounter] = useState(settings.tableCounter || 0);
  const [imageCounter, setImageCounter] = useState(settings.imageCounter || 0);
  const [markdownTableDialogOpen, setMarkdownTableDialogOpen] = useState(false);
  const [markdownTableContent, setMarkdownTableContent] = useState('');

  // 同步计数器到 settings
  useEffect(() => {
    if (imageCounter !== settings.imageCounter || tableCounter !== settings.tableCounter) {
      onSettingsChange({ imageCounter, tableCounter });
    }
  }, [imageCounter, tableCounter, settings.imageCounter, settings.tableCounter, onSettingsChange]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: false,
        allowBase64: true,
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'border-collapse border border-gray-300',
        },
      }),
      TableRow,
      TableHeader.configure({
        HTMLAttributes: {
          class: 'bg-gray-100 font-semibold',
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-gray-300 p-2',
        },
      }),
      Highlight.configure({
        multicolor: true,
      }),
      Placeholder.configure({
        placeholder: '开始写作...',
      }),
    ],
    content: content,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[400px] px-4 py-4',
        style: `
          --h1-font-size: ${settings.headingStyles.h1.fontSize};
          --h1-font-weight: ${settings.headingStyles.h1.fontWeight};
          --h1-color: ${settings.headingStyles.h1.color};
          --h1-margin-top: ${settings.headingStyles.h1.marginTop};
          --h1-margin-bottom: ${settings.headingStyles.h1.marginBottom};
          --h2-font-size: ${settings.headingStyles.h2.fontSize};
          --h2-font-weight: ${settings.headingStyles.h2.fontWeight};
          --h2-color: ${settings.headingStyles.h2.color};
          --h2-margin-top: ${settings.headingStyles.h2.marginTop};
          --h2-margin-bottom: ${settings.headingStyles.h2.marginBottom};
          --h3-font-size: ${settings.headingStyles.h3.fontSize};
          --h3-font-weight: ${settings.headingStyles.h3.fontWeight};
          --h3-color: ${settings.headingStyles.h3.color};
          --h3-margin-top: ${settings.headingStyles.h3.marginTop};
          --h3-margin-bottom: ${settings.headingStyles.h3.marginBottom};
        `,
      },
      handleKeyDown: (_view, event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 's') {
          event.preventDefault();
          onSave();
          return true;
        }
        return false;
      },
    },
  });

  // 当外部 content 变化时更新编辑器
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const updateEditorContent = useCallback(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [editor, content]);

  // 初始化内容
  // eslint-disable-next-line react-hooks/exhaustive-deps
  updateEditorContent();

  // 全局键盘快捷键监听 - 确保 Ctrl+S 始终有效
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        onSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSave]);

  if (!editor) {
    return null;
  }

  // 生成图片题注编号
  const generateImageCaptionNumber = () => {
    const nextNumber = imageCounter + 1;
    setImageCounter(nextNumber);
    return nextNumber;
  };

  // 生成表格题注编号
  const generateTableCaptionNumber = () => {
    const nextNumber = tableCounter + 1;
    setTableCounter(nextNumber);
    return nextNumber;
  };

  // 插入带题注的图片
  const insertImageWithCaption = (src: string, caption: string) => {
    const captionNumber = generateImageCaptionNumber();
    const captionText = caption.trim() 
      ? `图 ${captionNumber} ${caption}` 
      : `图 ${captionNumber}`;

    // 一次性插入图片和题注，确保顺序正确
    const imageHtml = `<img src="${src}" />`;
    const captionHtml = `<p class="image-caption">${escapeHtml(captionText)}</p>`;
    
    editor.chain().focus().insertContent(imageHtml + captionHtml).run();
    editor.chain().focus().enter().run();
  };

  // 处理文件选择（仅保存文件，不插入）
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  // 处理图片插入（文件或URL）
  const handleInsertImage = () => {
    // 优先处理文件
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        insertImageWithCaption(result, imageCaption);
        // 重置状态
        setSelectedFile(null);
        setImageCaption('');
        setImageUrl('');
        setImageDialogOpen(false);
        // 清空文件输入
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        toast.success('图片插入成功');
      };
      reader.readAsDataURL(selectedFile);
      return;
    }

    // 处理 URL
    if (imageUrl.trim()) {
      insertImageWithCaption(imageUrl.trim(), imageCaption);
      // 重置状态
      setSelectedFile(null);
      setImageCaption('');
      setImageUrl('');
      setImageDialogOpen(false);
      toast.success('图片插入成功');
      return;
    }

    toast.error('请选择文件或输入图片地址');
  };

  // 解析 Markdown 表格
  const parseMarkdownTable = (markdown: string): { headers: string[], rows: string[][], caption: string } | null => {
    const lines = markdown.trim().split('\n');
    if (lines.length < 2) return null;

    // 提取题注（第一行如果不是表格行，则作为题注）
    let caption = '';
    let startIndex = 0;
    const firstLine = lines[0].trim();
    if (!firstLine.startsWith('|') && firstLine) {
      caption = firstLine;
      startIndex = 1;
    }

    // 查找表格行（以 | 开头和结尾的行）
    const tableLines: string[] = [];
    for (let i = startIndex; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        tableLines.push(trimmed);
      }
    }

    if (tableLines.length < 1) return null;

    // 解析表头
    const headerLine = tableLines[0];
    const headers = headerLine
      .slice(1, -1)
      .split('|')
      .map(h => h.trim());

    // 跳过分隔线（第二行通常是 ---|---|--- 这种格式）
    let dataStartIndex = 1;
    if (tableLines.length > 1 && tableLines[1].includes('---')) {
      dataStartIndex = 2;
    }

    // 解析数据行
    const rows: string[][] = [];
    for (let i = dataStartIndex; i < tableLines.length; i++) {
      const cells = tableLines[i]
        .slice(1, -1)
        .split('|')
        .map(c => c.trim());
      rows.push(cells);
    }

    return { headers, rows, caption };
  };

  // 插入带题注的表格
  const insertTableWithCaption = (headers: string[], rows: string[][], caption?: string) => {
    const captionNumber = generateTableCaptionNumber();
    const captionText = caption?.trim() 
      ? `表 ${captionNumber} ${caption.trim()}` 
      : `表 ${captionNumber}`;

    // 构建表格 HTML
    let tableHTML = '<table class="border-collapse border border-gray-300 w-full"><thead><tr>';
    headers.forEach(header => {
      tableHTML += `<th class="bg-gray-100 font-semibold border border-gray-300 p-2">${escapeHtml(header)}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';
    
    rows.forEach(row => {
      tableHTML += '<tr>';
      row.forEach(cell => {
        // 将 <br> 标签转换回换行符处理
        const cellContent = cell.replace(/<br\s*\/?>/gi, '\n');
        tableHTML += `<td class="border border-gray-300 p-2">${escapeHtml(cellContent).replace(/\n/g, '<br>')}</td>`;
      });
      tableHTML += '</tr>';
    });
    tableHTML += '</tbody></table>';

    // 构建题注 HTML（在表格后面）
    const captionHtml = `<p class="table-caption">${escapeHtml(captionText)}</p>`;

    // 一次性插入表格和题注，确保题注在表格下方
    editor.chain().focus().insertContent(tableHTML + captionHtml).run();
    editor.chain().focus().enter().run();
  };

  // HTML 转义
  const escapeHtml = (text: string): string => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  };

  // 处理 Markdown 表格插入
  const handleInsertMarkdownTable = () => {
    if (!markdownTableContent.trim()) {
      toast.error('请输入 Markdown 表格内容');
      return;
    }

    const parsed = parseMarkdownTable(markdownTableContent);
    if (!parsed || parsed.rows.length === 0) {
      toast.error('无法解析表格，请检查格式');
      return;
    }

    insertTableWithCaption(parsed.headers, parsed.rows, parsed.caption);
    setMarkdownTableContent('');
    setMarkdownTableDialogOpen(false);
    toast.success('表格插入成功');
  };

  // 插入空白表格
  const handleInsertTable = () => {
    const rows: string[][] = [];
    for (let i = 0; i < tableRows - 1; i++) {
      const row: string[] = [];
      for (let j = 0; j < tableCols; j++) {
        row.push('');
      }
      rows.push(row);
    }
    
    const headers: string[] = [];
    for (let j = 0; j < tableCols; j++) {
      headers.push(`列 ${j + 1}`);
    }
    
    insertTableWithCaption(headers, rows);
    toast.success(`插入 ${tableRows}×${tableCols} 表格`);
  };

  // 删除整个表格（包括题注）
  const handleDeleteTableWithCaption = () => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;
    
    let depth = $from.depth;
    let tablePos = -1;
    
    while (depth > 0) {
      const node = $from.node(depth);
      if (node.type.name === 'table') {
        tablePos = $from.before(depth);
        break;
      }
      depth--;
    }

    if (tablePos === -1) {
      toast.error('未找到表格');
      return;
    }

    const tr = state.tr;
    const tableNode = state.doc.nodeAt(tablePos);
    
    if (!tableNode) return;

    let deleteFrom = tablePos;
    let deleteTo = tablePos + tableNode.nodeSize;

    const nodeAfter = state.doc.nodeAt(deleteTo);
    if (nodeAfter && nodeAfter.type.name === 'paragraph') {
      const textContent = nodeAfter.textContent;
      if (textContent.match(/^表\s+\d+/)) {
        deleteTo += nodeAfter.nodeSize;
      }
    }

    tr.delete(deleteFrom, deleteTo);
    editor.view.dispatch(tr);
    editor.view.focus();
    
    toast.success('表格已删除');
  };

  // 表格操作按钮组
  const TableOperations = () => (
    <div className="flex flex-wrap gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().addColumnBefore().run()}
        disabled={!editor.can().addColumnBefore()}
      >
        <Columns3 className="w-4 h-4 mr-1" />
        前插列
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().addColumnAfter().run()}
        disabled={!editor.can().addColumnAfter()}
      >
        <Columns3 className="w-4 h-4 mr-1" />
        后插列
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().deleteColumn().run()}
        disabled={!editor.can().deleteColumn()}
      >
        <Trash2 className="w-4 h-4 mr-1" />
        删除列
      </Button>
      <Separator orientation="vertical" className="h-6 mx-1" />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().addRowBefore().run()}
        disabled={!editor.can().addRowBefore()}
      >
        <Rows3 className="w-4 h-4 mr-1" />
        前插行
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().addRowAfter().run()}
        disabled={!editor.can().addRowAfter()}
      >
        <Rows3 className="w-4 h-4 mr-1" />
        后插行
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => editor.chain().focus().deleteRow().run()}
        disabled={!editor.can().deleteRow()}
      >
        <Trash2 className="w-4 h-4 mr-1" />
        删除行
      </Button>
      <Separator orientation="vertical" className="h-6 mx-1" />
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDeleteTableWithCaption}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 className="w-4 h-4 mr-1" />
        删除表格
      </Button>
    </div>
  );

  // 重置图片对话框状态
  const resetImageDialog = () => {
    setImageUrl('');
    setImageCaption('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg border shadow-sm">
      {/* 工具栏 */}
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-b bg-gray-50 rounded-t-lg">
        {/* 基础格式 */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={editor.isActive('bold') ? 'bg-gray-200' : ''}
          >
            <Bold className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={editor.isActive('italic') ? 'bg-gray-200' : ''}
          >
            <Italic className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={editor.isActive('strike') ? 'bg-gray-200' : ''}
          >
            <Strikethrough className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            className={editor.isActive('highlight') ? 'bg-gray-200' : ''}
          >
            <Highlighter className="w-4 h-4" />
          </Button>
        </div>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* 标题 */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={editor.isActive('heading', { level: 1 }) ? 'bg-gray-200' : ''}
          >
            <Heading1 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={editor.isActive('heading', { level: 2 }) ? 'bg-gray-200' : ''}
          >
            <Heading2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={editor.isActive('heading', { level: 3 }) ? 'bg-gray-200' : ''}
          >
            <Heading3 className="w-4 h-4" />
          </Button>
        </div>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* 列表 */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={editor.isActive('bulletList') ? 'bg-gray-200' : ''}
          >
            <List className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={editor.isActive('orderedList') ? 'bg-gray-200' : ''}
          >
            <ListOrdered className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={editor.isActive('blockquote') ? 'bg-gray-200' : ''}
          >
            <Quote className="w-4 h-4" />
          </Button>
        </div>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* 图片 */}
        <Dialog 
          open={imageDialogOpen} 
          onOpenChange={(open) => {
            setImageDialogOpen(open);
            if (!open) resetImageDialog();
          }}
        >
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <ImageIcon className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>插入图片</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              {/* 题注 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">题注（可选）</Label>
                <Input
                  placeholder="输入图片题注..."
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  将自动生成编号：图 {imageCounter + 1} {imageCaption || 'xxx'}
                </p>
              </div>

              <Separator />

              {/* 本地上传 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  <Upload className="w-3 h-3 inline mr-1" />
                  本地上传
                </Label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                />
                {selectedFile && (
                  <p className="text-xs text-green-600 mt-1">
                    已选择: {selectedFile.name}
                  </p>
                )}
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">或</span>
                </div>
              </div>

              {/* 图片链接 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  <Link className="w-3 h-3 inline mr-1" />
                  图片链接
                </Label>
                <Input
                  placeholder="https://example.com/image.jpg"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    // 如果输入了URL，清除文件选择
                    if (e.target.value) {
                      setSelectedFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }
                  }}
                />
              </div>

              <Button 
                onClick={handleInsertImage} 
                className="w-full"
                disabled={!selectedFile && !imageUrl.trim()}
              >
                {selectedFile ? '上传并插入' : '插入图片'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 表格 */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('table') ? 'bg-gray-200' : ''}
            >
              <TableIcon className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96">
            <div className="space-y-4">
              {/* 插入空白表格 */}
              <div>
                <h4 className="font-medium mb-2">插入空白表格</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">行数</label>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      value={tableRows}
                      onChange={(e) => setTableRows(Math.max(1, Math.min(20, parseInt(e.target.value) || 1)))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">列数</label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={tableCols}
                      onChange={(e) => setTableCols(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))}
                    />
                  </div>
                </div>
                <Button onClick={handleInsertTable} className="w-full mt-2">
                  <Plus className="w-4 h-4 mr-1" />
                  插入 {tableRows}×{tableCols} 表格
                </Button>
              </div>

              <Separator />

              {/* 从 Markdown 插入 */}
              <div>
                <h4 className="font-medium mb-2">从 Markdown 插入</h4>
                <p className="text-xs text-muted-foreground mb-2">
                  支持粘贴 Markdown 表格格式，自动解析并插入
                </p>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setMarkdownTableDialogOpen(true)}
                >
                  <FileSpreadsheet className="w-4 h-4 mr-1" />
                  粘贴 Markdown 表格
                </Button>
              </div>

              {editor.isActive('table') && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-medium mb-2">表格操作</h4>
                    <TableOperations />
                  </div>
                </>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* 清除格式 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
        >
          <Eraser className="w-4 h-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* 撤销重做 */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
          >
            <Undo className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
          >
            <Redo className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* 编辑器内容区 */}
      <div className="flex-1 overflow-auto relative">
        <EditorContent editor={editor} />

        {/* 浮动菜单 - 空行时显示 */}
        <FloatingMenu
          shouldShow={({ state }) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { selection } = state as any;
            const { $from, empty } = selection;
            return empty && $from.parent.type.name === 'paragraph' && $from.parent.textContent === '';
          }}
          className="flex items-center gap-1 bg-white border rounded-lg shadow-lg p-1"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setImageDialogOpen(true);
            }}
          >
            <ImageIcon className="w-4 h-4 mr-1" />
            图片
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMarkdownTableDialogOpen(true)}
          >
            <TableIcon className="w-4 h-4 mr-1" />
            表格
          </Button>
        </FloatingMenu>

        {/* 气泡菜单 - 选中文字时显示 */}
        <BubbleMenu
          shouldShow={({ state }) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { selection } = state as any;
            const { empty } = selection;
            return !empty;
          }}
          className="flex items-center gap-1 bg-white border rounded-lg shadow-lg p-1"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={editor.isActive('bold') ? 'bg-gray-200' : ''}
          >
            <Bold className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={editor.isActive('italic') ? 'bg-gray-200' : ''}
          >
            <Italic className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            className={editor.isActive('highlight') ? 'bg-gray-200' : ''}
          >
            <Highlighter className="w-4 h-4" />
          </Button>
        </BubbleMenu>
      </div>

      {/* 底部状态栏 */}
      <div className="flex items-center justify-between px-4 py-2 border-t bg-gray-50 rounded-b-lg text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>
            字数: {editor.getText().replace(/\s/g, '').length}
          </span>
          <span>
            字符: {editor.getText().length}
          </span>
          <span>
            图片: {imageCounter}
          </span>
          <span>
            表格: {tableCounter}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>Ctrl+S 保存</span>
        </div>
      </div>

      {/* Markdown 表格插入对话框 */}
      <Dialog open={markdownTableDialogOpen} onOpenChange={setMarkdownTableDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>粘贴 Markdown 表格</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Markdown 表格内容</Label>
              <Textarea
                value={markdownTableContent}
                onChange={(e) => setMarkdownTableContent(e.target.value)}
                placeholder={`黑名单管理用例表
| 用例条目 | 内容 |
| --- | --- |
| 用例名称 | 黑名单管理 |
| 参与者 | 管理员, 系统定时任务 |`}
                className="min-h-[300px] font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground mt-2">
                提示：
                <br/>• 支持标准 Markdown 表格格式（以 | 开头和结尾）
                <br/>• 单元格内换行使用 &lt;br&gt; 标签
                <br/>• 表格前的文字会作为题注
                <br/>• 将自动生成编号：表 {tableCounter + 1}
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setMarkdownTableContent('')}
              >
                清空
              </Button>
              <Button 
                className="flex-1"
                onClick={handleInsertMarkdownTable}
                disabled={!markdownTableContent.trim()}
              >
                插入表格
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 隐藏的文件输入 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  );
}
