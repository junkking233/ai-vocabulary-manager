import { useState } from 'react';
import { Settings, FileText, Type, AlignLeft, Layout } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import type { ExportSettings } from '@/types';

interface ExportSettingsDialogProps {
    settings: ExportSettings;
    onSettingsChange: (settings: ExportSettings) => void;
}

// 中文字体列表
const chineseFontOptions = [
    { value: '宋体', label: '宋体' },
    { value: '黑体', label: '黑体' },
    { value: '楷体', label: '楷体' },
    { value: '仿宋', label: '仿宋' },
    { value: '微软雅黑', label: '微软雅黑' },
    { value: '华文宋体', label: '华文宋体' },
    { value: '华文中宋', label: '华文中宋' },
    { value: '方正书宋', label: '方正书宋' },
];

// 西文字体列表
const westernFontOptions = [
    { value: 'Times New Roman', label: 'Times New Roman' },
    { value: 'Arial', label: 'Arial' },
    { value: 'Calibri', label: 'Calibri' },
    { value: 'Cambria', label: 'Cambria' },
    { value: 'Georgia', label: 'Georgia' },
    { value: 'Verdana', label: 'Verdana' },
    { value: 'Consolas', label: 'Consolas' },
    { value: 'Courier New', label: 'Courier New' },
];

// 对齐方式选项
const alignmentOptions = [
    { value: 'left', label: '左对齐' },
    { value: 'center', label: '居中' },
    { value: 'right', label: '右对齐' },
    { value: 'justify', label: '两端对齐' },
    { value: 'both', label: '分散对齐' },
];

// 间距单位选项
const spacingUnitOptions = [
    { value: 'pt', label: '磅' },
    { value: 'line', label: '行' },
];

// 行距类型选项
const lineSpacingOptions = [
    { value: 'auto', label: '自动' },
    { value: 'single', label: '单倍行距' },
    { value: 'oneHalf', label: '1.5 倍行距' },
    { value: 'double', label: '2 倍行距' },
    { value: 'atLeast', label: '最小值' },
    { value: 'exact', label: '固定值' },
];

// 字号对照表（磅 -> 中文/英文名称）
const fontSizeMap: { pt: number; cn: string; en: string }[] = [
    { pt: 42, cn: '初号', en: '14pt' },
    { pt: 36, cn: '小初', en: '12pt' },
    { pt: 26, cn: '一号', en: '9pt' },
    { pt: 24, cn: '小一', en: '8.5pt' },
    { pt: 22, cn: '二号', en: '8pt' },
    { pt: 18, cn: '小二', en: '6.5pt' },
    { pt: 16, cn: '三号', en: '6pt' },
    { pt: 15, cn: '小三', en: '5.5pt' },
    { pt: 14, cn: '四号', en: '5pt' },
    { pt: 12, cn: '小四', en: '4.5pt' },
    { pt: 10.5, cn: '五号', en: '3.5pt' },
    { pt: 9, cn: '小五', en: '3pt' },
    { pt: 7.5, cn: '六号', en: '2.5pt' },
    { pt: 6.5, cn: '小六', en: '2pt' },
    { pt: 5.5, cn: '七号', en: '1.5pt' },
    { pt: 5, cn: '八号', en: '1pt' },
];

// 根据磅数获取字号名称
function getFontSizeName(pt: number): string {
    const exactMatch = fontSizeMap.find(s => s.pt === pt);
    if (exactMatch) return `${exactMatch.cn} (${pt}磅)`;
    
    // 找最接近的
    const closest = fontSizeMap.reduce((prev, curr) => 
        Math.abs(curr.pt - pt) < Math.abs(prev.pt - pt) ? curr : prev
    );
    return `约${closest.cn} (${pt}磅)`;
}

export function ExportSettingsDialog({ settings, onSettingsChange }: ExportSettingsDialogProps) {
    const [open, setOpen] = useState(false);
    const [localSettings, setLocalSettings] = useState<ExportSettings>(settings);
    const [activeTab, setActiveTab] = useState<'font' | 'paragraph' | 'page' | 'headings'>('font');

    const handleSave = () => {
        onSettingsChange(localSettings);
        setOpen(false);
    };

    const updateFont = (key: keyof ExportSettings['font'], value: string | number) => {
        setLocalSettings({
            ...localSettings,
            font: { ...localSettings.font, [key]: value },
        });
    };

    const updateParagraph = (key: keyof ExportSettings['paragraph'], value: string | number | boolean) => {
        setLocalSettings({
            ...localSettings,
            paragraph: { ...localSettings.paragraph, [key]: value },
        });
    };

    const updatePage = (key: keyof ExportSettings['page'], value: number) => {
        setLocalSettings({
            ...localSettings,
            page: { ...localSettings.page, [key]: value },
        });
    };

    const updateHeading = (level: 'h1' | 'h2' | 'h3', key: string, value: string | number | boolean) => {
        setLocalSettings({
            ...localSettings,
            headings: {
                ...localSettings.headings,
                [level]: { ...localSettings.headings[level], [key]: value },
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <Settings className="w-4 h-4" />
                    导出设置
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Word 导出设置
                    </DialogTitle>
                </DialogHeader>

                {/* 选项卡 */}
                <div className="flex gap-1 p-1 bg-muted rounded-lg mb-4">
                    <button
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${activeTab === 'font' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                            }`}
                        onClick={() => setActiveTab('font')}
                    >
                        <Type className="w-4 h-4" />
                        字体
                    </button>
                    <button
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${activeTab === 'paragraph' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                            }`}
                        onClick={() => setActiveTab('paragraph')}
                    >
                        <AlignLeft className="w-4 h-4" />
                        段落
                    </button>
                    <button
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${activeTab === 'page' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                            }`}
                        onClick={() => setActiveTab('page')}
                    >
                        <Layout className="w-4 h-4" />
                        页面
                    </button>
                    <button
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${activeTab === 'headings' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                            }`}
                        onClick={() => setActiveTab('headings')}
                    >
                        <span className="font-bold">H</span>
                        标题
                    </button>
                </div>

                {/* 字体设置 */}
                {activeTab === 'font' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>中文字体</Label>
                                <select
                                    value={localSettings.font.name}
                                    onChange={(e) => updateFont('name', e.target.value)}
                                    className="w-full mt-1.5 h-10 px-3 py-2 border rounded-md bg-background"
                                >
                                    {chineseFontOptions.map((font) => (
                                        <option key={font.value} value={font.value}>
                                            {font.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <Label>西文字体</Label>
                                <select
                                    value={localSettings.font.westernName}
                                    onChange={(e) => updateFont('westernName', e.target.value)}
                                    className="w-full mt-1.5 h-10 px-3 py-2 border rounded-md bg-background"
                                >
                                    {westernFontOptions.map((font) => (
                                        <option key={font.value} value={font.value}>
                                            {font.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <Label>字号</Label>
                            <div className="mt-1.5 flex gap-2">
                                <select
                                    value={localSettings.font.size}
                                    onChange={(e) => updateFont('size', Number(e.target.value))}
                                    className="flex-1 h-10 px-3 py-2 border rounded-md bg-background"
                                >
                                    {fontSizeMap.map((size) => (
                                        <option key={size.pt} value={size.pt}>
                                            {size.cn} / {size.en} = {size.pt}磅
                                        </option>
                                    ))}
                                </select>
                                <Input
                                    type="number"
                                    min={5}
                                    max={100}
                                    step={0.5}
                                    value={localSettings.font.size}
                                    onChange={(e) => updateFont('size', Number(e.target.value))}
                                    className="w-24"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                当前：{getFontSizeName(localSettings.font.size)}
                            </p>
                            <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-muted-foreground">
                                <details>
                                    <summary className="cursor-pointer hover:text-foreground">查看字号对照表</summary>
                                    <table className="w-full mt-2 text-left">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="py-1">中文字号</th>
                                                <th className="py-1">英文名称</th>
                                                <th className="py-1">磅数</th>
                                                <th className="py-1">用途</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr className="border-b"><td>初号</td><td>14pt</td><td>42磅</td><td>大标题</td></tr>
                                            <tr className="border-b"><td>小初</td><td>12pt</td><td>36磅</td><td>大标题</td></tr>
                                            <tr className="border-b"><td>一号</td><td>9pt</td><td>26磅</td><td>标题</td></tr>
                                            <tr className="border-b"><td>小一</td><td>8.5pt</td><td>24磅</td><td>标题</td></tr>
                                            <tr className="border-b"><td>二号</td><td>8pt</td><td>22磅</td><td>标题</td></tr>
                                            <tr className="border-b"><td>小二</td><td>6.5pt</td><td>18磅</td><td>标题</td></tr>
                                            <tr className="border-b"><td>三号</td><td>6pt</td><td>16磅</td><td>小标题</td></tr>
                                            <tr className="border-b"><td>小三</td><td>5.5pt</td><td>15磅</td><td>小标题</td></tr>
                                            <tr className="border-b"><td>四号</td><td>5pt</td><td>14磅</td><td>正文</td></tr>
                                            <tr className="border-b bg-blue-50"><td>小四</td><td>4.5pt</td><td>12磅</td><td><strong>正文常用</strong></td></tr>
                                            <tr className="border-b"><td>五号</td><td>3.5pt</td><td>10.5磅</td><td>正文</td></tr>
                                            <tr className="border-b"><td>小五</td><td>3pt</td><td>9磅</td><td>注释</td></tr>
                                            <tr className="border-b"><td>六号</td><td>2.5pt</td><td>7.5磅</td><td>注释</td></tr>
                                            <tr className="border-b"><td>小六</td><td>2pt</td><td>6.5磅</td><td>注释</td></tr>
                                            <tr><td>七号</td><td>1.5pt</td><td>5.5磅</td><td>极小字</td></tr>
                                        </tbody>
                                    </table>
                                </details>
                            </div>
                        </div>

                        <div>
                            <Label>字体颜色</Label>
                            <div className="flex gap-2 mt-1.5">
                                <Input
                                    type="color"
                                    value={localSettings.font.color}
                                    onChange={(e) => updateFont('color', e.target.value)}
                                    className="w-14 h-10 p-1"
                                />
                                <Input
                                    type="text"
                                    value={localSettings.font.color}
                                    onChange={(e) => updateFont('color', e.target.value)}
                                    className="flex-1"
                                    placeholder="#000000"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 段落设置 */}
                {activeTab === 'paragraph' && (
                    <div className="space-y-4">
                        {/* 缩进 */}
                        <div className="space-y-3">
                            <h4 className="text-sm font-medium text-muted-foreground">缩进</h4>
                            <div>
                                <Label>首行缩进（字符）</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={10}
                                    step={0.5}
                                    value={localSettings.paragraph.firstLineIndent}
                                    onChange={(e) => updateParagraph('firstLineIndent', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                            </div>
                        </div>

                        <Separator />

                        {/* 段前间距 */}
                        <div className="space-y-3">
                            <h4 className="text-sm font-medium text-muted-foreground">段前间距</h4>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={localSettings.paragraph.spaceBefore}
                                        onChange={(e) => updateParagraph('spaceBefore', Number(e.target.value))}
                                    />
                                </div>
                                <select
                                    value={localSettings.paragraph.spaceBeforeUnit}
                                    onChange={(e) => updateParagraph('spaceBeforeUnit', e.target.value as 'pt' | 'line')}
                                    className="w-24 h-10 px-3 py-2 border rounded-md bg-background"
                                >
                                    {spacingUnitOptions.map((unit) => (
                                        <option key={unit.value} value={unit.value}>
                                            {unit.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* 段后间距 */}
                        <div className="space-y-3">
                            <h4 className="text-sm font-medium text-muted-foreground">段后间距</h4>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={localSettings.paragraph.spaceAfter}
                                        onChange={(e) => updateParagraph('spaceAfter', Number(e.target.value))}
                                    />
                                </div>
                                <select
                                    value={localSettings.paragraph.spaceAfterUnit}
                                    onChange={(e) => updateParagraph('spaceAfterUnit', e.target.value as 'pt' | 'line')}
                                    className="w-24 h-10 px-3 py-2 border rounded-md bg-background"
                                >
                                    {spacingUnitOptions.map((unit) => (
                                        <option key={unit.value} value={unit.value}>
                                            {unit.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <Separator />

                        {/* 行距 */}
                        <div className="space-y-3">
                            <h4 className="text-sm font-medium text-muted-foreground">行距</h4>
                            <select
                                value={localSettings.paragraph.lineSpacingType}
                                onChange={(e) => updateParagraph('lineSpacingType', e.target.value)}
                                className="w-full h-10 px-3 py-2 border rounded-md bg-background"
                            >
                                {lineSpacingOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <div>
                                <Label>设置值</Label>
                                <div className="flex items-center gap-2 mt-1.5">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={100}
                                        step={0.5}
                                        value={localSettings.paragraph.lineSpacingValue}
                                        onChange={(e) => updateParagraph('lineSpacingValue', Number(e.target.value))}
                                    />
                                    <span className="text-sm text-muted-foreground w-12">
                                        {localSettings.paragraph.lineSpacingType === 'exact' ? '磅' : 
                                         localSettings.paragraph.lineSpacingType === 'atLeast' ? '磅' : '倍'}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    提示：选择"固定值"时单位为磅(如20)，其他类型为倍数
                                </p>
                            </div>
                        </div>

                        <Separator />

                        {/* 对齐方式 */}
                        <div>
                            <Label>对齐方式</Label>
                            <select
                                value={localSettings.paragraph.alignment}
                                onChange={(e) => updateParagraph('alignment', e.target.value)}
                                className="w-full mt-1.5 h-10 px-3 py-2 border rounded-md bg-background"
                            >
                                {alignmentOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {/* 页面设置 */}
                {activeTab === 'page' && (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">设置导出 Word 文档的页面边距（单位：厘米）</p>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>上边距</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={localSettings.page.marginTop}
                                    onChange={(e) => updatePage('marginTop', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                            </div>
                            <div>
                                <Label>下边距</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={localSettings.page.marginBottom}
                                    onChange={(e) => updatePage('marginBottom', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>左边距</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={localSettings.page.marginLeft}
                                    onChange={(e) => updatePage('marginLeft', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                            </div>
                            <div>
                                <Label>右边距</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={10}
                                    step={0.1}
                                    value={localSettings.page.marginRight}
                                    onChange={(e) => updatePage('marginRight', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 标题设置 */}
                {activeTab === 'headings' && (
                    <div className="space-y-6">
                        {(['h1', 'h2', 'h3'] as const).map((level) => (
                            <div key={level} className="p-4 border rounded-lg">
                                <h4 className="font-medium mb-3">
                                    {level === 'h1' ? '一级标题' : level === 'h2' ? '二级标题' : '三级标题'}
                                </h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <Label className="text-xs">中文字体</Label>
                                        <select
                                            value={localSettings.headings[level].fontName}
                                            onChange={(e) => updateHeading(level, 'fontName', e.target.value)}
                                            className="w-full mt-1 h-9 px-2 py-1 border rounded-md bg-background text-sm"
                                        >
                                            {chineseFontOptions.map((font) => (
                                                <option key={font.value} value={font.value}>
                                                    {font.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <Label className="text-xs">西文字体</Label>
                                        <select
                                            value={localSettings.headings[level].fontWesternName}
                                            onChange={(e) => updateHeading(level, 'fontWesternName', e.target.value)}
                                            className="w-full mt-1 h-9 px-2 py-1 border rounded-md bg-background text-sm"
                                        >
                                            {westernFontOptions.map((font) => (
                                                <option key={font.value} value={font.value}>
                                                    {font.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-4 gap-3 mt-3">
                                    <div>
                                        <Label className="text-xs">字号</Label>
                                        <select
                                            value={localSettings.headings[level].fontSize}
                                            onChange={(e) => updateHeading(level, 'fontSize', Number(e.target.value))}
                                            className="w-full mt-1 h-9 px-2 py-1 border rounded-md bg-background text-sm"
                                        >
                                            {fontSizeMap.map((size) => (
                                                <option key={size.pt} value={size.pt}>
                                                    {size.cn}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <Label className="text-xs">颜色</Label>
                                        <div className="flex items-center gap-1 mt-1">
                                            <Input
                                                type="color"
                                                value={localSettings.headings[level].color}
                                                onChange={(e) => updateHeading(level, 'color', e.target.value)}
                                                className="w-10 h-9 p-1"
                                            />
                                            <span className="text-xs text-muted-foreground">{localSettings.headings[level].color}</span>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-xs">段前距</Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            max={72}
                                            value={localSettings.headings[level].spaceBefore}
                                            onChange={(e) => updateHeading(level, 'spaceBefore', Number(e.target.value))}
                                            className="mt-1 h-9"
                                        />
                                    </div>
                                    <div>
                                        <Label className="text-xs">段后距</Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            max={72}
                                            value={localSettings.headings[level].spaceAfter}
                                            onChange={(e) => updateHeading(level, 'spaceAfter', Number(e.target.value))}
                                            className="mt-1 h-9"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 mt-3">
                                    <label className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={localSettings.headings[level].bold}
                                            onChange={(e) => updateHeading(level, 'bold', e.target.checked)}
                                            className="w-4 h-4 rounded"
                                        />
                                        加粗
                                    </label>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* 保存按钮 */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        取消
                    </Button>
                    <Button onClick={handleSave}>
                        保存设置
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
