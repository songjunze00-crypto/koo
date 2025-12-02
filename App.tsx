import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { formatLessonPlan } from './services/geminiService';
import { processFile } from './services/fileHelper';
import { LoadingState, ProcessedFile, HistoryItem } from './types';
import { 
  ArrowRight, 
  Copy, 
  Check, 
  RotateCcw, 
  Sparkles, 
  Eraser, 
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  Tags,
  Layout,
  Clock,
  Trash2,
  ChevronRight
} from 'lucide-react';

const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>('');
  const [uploadedFiles, setUploadedFiles] = useState<ProcessedFile[]>([]);
  
  // Output states - split into 3 parts
  const [headerContent, setHeaderContent] = useState<string>('');
  const [bodyContent, setBodyContent] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('');
  
  const [loadingState, setLoadingState] = useState<LoadingState>({ status: 'idle' });
  
  // Copy states
  const [copiedHeader, setCopiedHeader] = useState<boolean>(false);
  const [copiedBody, setCopiedBody] = useState<boolean>(false);
  const [copiedKeywords, setCopiedKeywords] = useState<boolean>(false);
  
  // History states
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history from local storage on mount
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('lessonPlanHistory');
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  const saveHistoryItem = (newItem: HistoryItem) => {
    setHistory(prev => {
      const updated = [newItem, ...prev].slice(0, 50); // Keep last 50 items
      localStorage.setItem('lessonPlanHistory', JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = () => {
    if (confirm('确定要清空所有历史记录吗？')) {
      setHistory([]);
      localStorage.removeItem('lessonPlanHistory');
    }
  };

  const restoreHistoryItem = (item: HistoryItem) => {
    setHeaderContent(item.headerContent);
    setBodyContent(item.bodyContent);
    setKeywords(item.keywords);
    setInputText(item.inputText); // Restore the input text too
    setShowHistory(false);
  };

  const deleteHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHistory(prev => {
      const updated = prev.filter(item => item.id !== id);
      localStorage.setItem('lessonPlanHistory', JSON.stringify(updated));
      return updated;
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    setLoadingState({ status: 'loading', message: '正在解析文件...' });
    
    try {
      const newProcessedFiles: ProcessedFile[] = [];
      for (let i = 0; i < files.length; i++) {
        const processed = await processFile(files[i]);
        newProcessedFiles.push(processed);
      }
      
      // Merge new files with existing ones
      setUploadedFiles(prev => [...prev, ...newProcessedFiles]);
      setLoadingState({ status: 'idle' });
    } catch (err) {
      setLoadingState({ 
        status: 'error', 
        message: err instanceof Error ? err.message : '文件解析失败' 
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = useCallback(async () => {
    if (!inputText.trim() && uploadedFiles.length === 0) {
      setLoadingState({ status: 'error', message: '请输入教案内容或上传文件' });
      return;
    }

    setLoadingState({ status: 'loading' });
    setHeaderContent('');
    setBodyContent('');
    setKeywords('');
    setCopiedHeader(false);
    setCopiedBody(false);
    setCopiedKeywords(false);

    try {
      const formatted = await formatLessonPlan(inputText, uploadedFiles);
      
      // Parse the 3 sections using delimiters
      const firstSplit = formatted.split('<!-- HEADER_END -->');
      
      let newHeader = '';
      let newBody = '';
      let newKeywords = '';

      if (firstSplit.length > 0) {
        newHeader = firstSplit[0].trim();
      }
      
      if (firstSplit.length > 1) {
        const secondSplit = firstSplit[1].split('<!-- KEYWORDS_SPLIT -->');
        newBody = secondSplit[0].trim();
        if (secondSplit.length > 1) {
          newKeywords = secondSplit[1].trim();
        }
      }

      setHeaderContent(newHeader);
      setBodyContent(newBody);
      setKeywords(newKeywords);
      setLoadingState({ status: 'success' });

      // Save to history
      const titleMatch = newHeader.match(/课程标题[：:]\s*(.+)/);
      const title = titleMatch ? titleMatch[1] : '未命名教案';
      
      saveHistoryItem({
        id: Date.now().toString(),
        timestamp: Date.now(),
        title,
        headerContent: newHeader,
        bodyContent: newBody,
        keywords: newKeywords,
        inputText
      });

    } catch (error: any) {
      setLoadingState({ 
        status: 'error', 
        message: error.message || '生成失败，请重试' 
      });
    }
  }, [inputText, uploadedFiles]);

  const copyToClipboard = async (text: string, type: 'header' | 'body' | 'keywords') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'header') setCopiedHeader(true);
      if (type === 'body') setCopiedBody(true);
      if (type === 'keywords') setCopiedKeywords(true);
      
      setTimeout(() => {
        if (type === 'header') setCopiedHeader(false);
        if (type === 'body') setCopiedBody(false);
        if (type === 'keywords') setCopiedKeywords(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleClear = () => {
    setInputText('');
    setUploadedFiles([]);
    setHeaderContent('');
    setBodyContent('');
    setKeywords('');
    setLoadingState({ status: 'idle' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-rose-50 text-gray-800">
      <Header onHistoryClick={() => setShowHistory(true)} />

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
          
          {/* Left Column: Input */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-rose-100 overflow-hidden flex flex-col h-full min-h-[500px]">
              <div className="p-4 border-b border-rose-50 bg-rose-50/30 flex items-center justify-between">
                <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                  <Sparkles size={18} className="text-rose-500" />
                  输入内容
                </h2>
                <button 
                  onClick={handleClear}
                  className="text-xs text-gray-400 hover:text-rose-500 flex items-center gap-1 transition-colors"
                >
                  <Eraser size={14} /> 清空
                </button>
              </div>
              
              <div className="flex-grow p-4 flex flex-col gap-4">
                <textarea
                  className="flex-grow w-full p-4 rounded-lg border border-gray-200 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition-all resize-none text-gray-700 placeholder-gray-300 custom-scrollbar outline-none text-base"
                  placeholder="在此粘贴您的原始教案内容..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
                
                {uploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 animate-fade-in">
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center gap-2 bg-rose-50 text-rose-700 px-3 py-1.5 rounded-lg text-sm border border-rose-100 group">
                        {file.type === 'image' ? <ImageIcon size={14} /> : <FileText size={14} />}
                        <span className="truncate max-w-[150px]">{file.name}</span>
                        <button 
                          onClick={() => handleRemoveFile(index)}
                          className="hover:bg-rose-100 rounded-full p-0.5 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*,.pdf"
                    multiple
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-rose-300 hover:text-rose-600 transition-all text-sm font-medium"
                  >
                    <Upload size={18} />
                    上传图片/PDF
                  </button>
                  
                  <button
                    onClick={handleGenerate}
                    disabled={loadingState.status === 'loading'}
                    className={`flex-grow flex items-center justify-center gap-2 px-6 py-2 rounded-lg text-white font-medium transition-all shadow-md hover:shadow-lg ${
                      loadingState.status === 'loading'
                        ? 'bg-gray-400 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700'
                    }`}
                  >
                    {loadingState.status === 'loading' ? (
                      <>
                        <RotateCcw className="animate-spin" size={20} />
                        处理中...
                      </>
                    ) : (
                      <>
                        <Sparkles size={20} />
                        一键整理
                      </>
                    )}
                  </button>
                </div>
                {loadingState.status === 'error' && (
                  <div className="text-red-500 text-sm bg-red-50 p-2 rounded border border-red-100 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    {loadingState.message}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Result */}
          <div className="flex flex-col h-full min-h-[500px]">
            {(!headerContent && !bodyContent) ? (
              <div className="flex-grow flex flex-col items-center justify-center text-gray-400 bg-white/50 border border-dashed border-gray-300 rounded-xl p-8 text-center">
                <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                  <Layout size={40} className="text-rose-200" />
                </div>
                <p className="text-lg font-medium text-gray-500">等待生成结果</p>
                <p className="text-sm mt-2 max-w-xs">在左侧输入内容或上传文件，点击整理按钮即可生成标准化教案</p>
              </div>
            ) : (
              <div className="space-y-6 animate-fade-in pb-10">
                
                {/* Header Card */}
                {headerContent && (
                  <div className="bg-white rounded-xl border border-rose-100 shadow-sm overflow-hidden group">
                    <div className="bg-rose-50/50 px-4 py-2 border-b border-rose-100 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-rose-800 flex items-center gap-2">
                        <Tags size={16} /> 基础信息
                      </h3>
                      <button 
                        onClick={() => copyToClipboard(headerContent, 'header')}
                        className="text-gray-400 hover:text-rose-600 transition-colors p-1"
                        title="复制"
                      >
                        {copiedHeader ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                    <div className="p-4 relative">
                      <div className="text-gray-700 font-medium bg-rose-50/30 p-4 rounded-lg border border-rose-100 whitespace-pre-wrap leading-relaxed">
                        {headerContent}
                      </div>
                    </div>
                  </div>
                )}

                {/* Body Card */}
                {bodyContent && (
                  <div className="bg-white rounded-xl border border-rose-100 shadow-sm overflow-hidden group">
                    <div className="bg-rose-50/50 px-4 py-2 border-b border-rose-100 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-rose-800 flex items-center gap-2">
                        <FileText size={16} /> 教案正文
                      </h3>
                      <button 
                        onClick={() => copyToClipboard(bodyContent, 'body')}
                        className="text-gray-400 hover:text-rose-600 transition-colors p-1"
                        title="复制"
                      >
                        {copiedBody ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                    <div className="p-6">
                      <div className="text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-base">
                        {bodyContent}
                      </div>
                    </div>
                  </div>
                )}

                {/* Keywords Card */}
                {keywords && (
                  <div className="bg-white rounded-xl border border-rose-100 shadow-sm overflow-hidden group">
                    <div className="bg-rose-50/50 px-4 py-2 border-b border-rose-100 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-rose-800 flex items-center gap-2">
                        <Tags size={16} /> SEO 关键词
                      </h3>
                      <button 
                        onClick={() => copyToClipboard(keywords, 'keywords')}
                        className="text-gray-400 hover:text-rose-600 transition-colors p-1"
                        title="复制"
                      >
                        {copiedKeywords ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                    <div className="p-4">
                      <div className="bg-gray-50 text-rose-500 p-3 rounded-lg text-sm font-medium whitespace-pre-wrap">
                        {keywords}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {/* History Drawer */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex">
          <div 
            className="absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity"
            onClick={() => setShowHistory(false)}
          ></div>
          <div className="relative w-full max-w-md bg-white shadow-2xl h-full ml-auto flex flex-col animate-slide-in-right">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-rose-50/50">
              <h2 className="font-bold text-gray-800 flex items-center gap-2">
                <Clock size={18} className="text-rose-500" />
                历史记录
              </h2>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button 
                    onClick={clearHistory}
                    className="text-xs text-gray-500 hover:text-red-500 flex items-center gap-1 px-2 py-1 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={14} /> 清空
                  </button>
                )}
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-1 hover:bg-gray-100 rounded-full text-gray-500"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-grow overflow-y-auto custom-scrollbar p-4">
              {history.length === 0 ? (
                <div className="text-center text-gray-400 mt-20">
                  <Clock size={48} className="mx-auto mb-4 text-gray-200" />
                  <p>暂无历史记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div 
                      key={item.id}
                      onClick={() => restoreHistoryItem(item)}
                      className="bg-white border border-gray-100 rounded-lg p-3 hover:border-rose-200 hover:shadow-sm transition-all cursor-pointer group"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-medium text-gray-800 line-clamp-1">{item.title}</h3>
                        <button 
                          onClick={(e) => deleteHistoryItem(e, item.id)}
                          className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mb-2">
                        {new Date(item.timestamp).toLocaleString()}
                      </p>
                      <div className="flex items-center text-xs text-rose-500 font-medium">
                        恢复内容 <ChevronRight size={12} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
