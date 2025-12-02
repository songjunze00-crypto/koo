import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-rose-100 mt-auto py-6">
      <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} 幼教笔记助手 | 专为幼儿园老师设计</p>
      </div>
    </footer>
  );
};