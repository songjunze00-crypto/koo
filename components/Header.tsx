
import React from 'react';
import { BookOpen, Sparkles, History as HistoryIcon } from 'lucide-react';

interface HeaderProps {
  onHistoryClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onHistoryClick }) => {
  return (
    <header className="bg-white border-b border-rose-100 shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-rose-500 p-2 rounded-lg text-white">
            <BookOpen size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">幼教笔记助手</h1>
            <p className="text-xs text-rose-500 font-medium">AI 智能教案分段 & 美化</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <button 
            onClick={onHistoryClick}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-rose-600 bg-gray-50 hover:bg-rose-50 px-3 py-1.5 rounded-full transition-colors border border-gray-200 hover:border-rose-200"
            title="查看生成历史"
          >
            <HistoryIcon size={16} />
            <span className="hidden sm:inline">历史记录</span>
          </button>
          <div className="hidden sm:flex items-center gap-1 text-sm text-gray-500 bg-rose-50 px-3 py-1 rounded-full">
            <Sparkles size={14} className="text-rose-400" />
            <span>Powered by Gemini 2.5</span>
          </div>
        </div>
      </div>
    </header>
  );
};
