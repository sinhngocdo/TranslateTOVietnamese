
import React, { useState, useEffect } from 'react';
import { Language, EditMode, HistoryItem, InputMode, GroundingSource } from './types';
import { gemini } from './services/geminiService';
import { LanguageSelector } from './components/LanguageSelector';
import { EditModeSelector } from './components/EditModeSelector';

const App: React.FC = () => {
  const [sourceText, setSourceText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [currentSources, setCurrentSources] = useState<GroundingSource[]>([]);
  const [inputMode, setInputMode] = useState<InputMode>(InputMode.TEXT);
  const [sourceLang, setSourceLang] = useState<Language>(Language.AUTO);
  const [targetLang, setTargetLang] = useState<Language>(Language.VIETNAMESE);
  const [editMode, setEditMode] = useState<EditMode>(EditMode.NORMAL);
  const [isTranslating, setIsTranslating] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('translation_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('translation_history', JSON.stringify(history));
  }, [history]);

  const handleTranslate = async () => {
    const contentToProcess = inputMode === InputMode.TEXT ? sourceText : urlInput;
    if (!contentToProcess.trim()) return;

    setIsTranslating(true);
    setTranslatedText('');
    setCurrentSources([]);
    
    try {
      if (inputMode === InputMode.URL) {
        const result = await gemini.translateUrl(urlInput, targetLang, editMode);
        setTranslatedText(result.text);
        setCurrentSources(result.sources);

        const newHistoryItem: HistoryItem = {
          id: Date.now().toString(),
          originalText: urlInput,
          translatedText: result.text.substring(0, 500) + (result.text.length > 500 ? '...' : ''),
          timestamp: Date.now(),
          sources: result.sources
        };
        setHistory(prev => [newHistoryItem, ...prev].slice(0, 10));
      } else {
        let fullText = '';
        const stream = gemini.translateStream(sourceText, sourceLang, targetLang, editMode);
        
        for await (const chunk of stream) {
          fullText += chunk;
          setTranslatedText(prev => prev + chunk);
        }

        const newHistoryItem: HistoryItem = {
          id: Date.now().toString(),
          originalText: sourceText,
          translatedText: fullText,
          timestamp: Date.now(),
        };
        setHistory(prev => [newHistoryItem, ...prev].slice(0, 10));
      }
    } catch (error) {
      alert("Lỗi: " + (error instanceof Error ? error.message : "Xử lý thất bại"));
    } finally {
      setIsTranslating(false);
    }
  };

  const openInNewTab = () => {
    if (!translatedText) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bản dịch: ${inputMode === InputMode.URL ? urlInput : 'Văn bản'}</title>
          <meta charset="UTF-8">
          <script src="https://cdn.tailwindcss.com?plugins=typography"></script>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Inter', sans-serif; background-color: #f8fafc; }
          </style>
        </head>
        <body class="p-8 md:p-16">
          <div class="max-w-4xl mx-auto bg-white p-12 rounded-3xl shadow-xl border border-slate-100">
            <header class="mb-8 pb-8 border-b border-slate-100">
              <h1 class="text-3xl font-bold text-slate-900 mb-2">Bản dịch AI</h1>
              <p class="text-slate-500 text-sm">Nguồn: <a href="${urlInput}" class="text-indigo-600 underline">${urlInput || 'Văn bản trực tiếp'}</a></p>
            </header>
            <article class="prose prose-slate prose-lg max-w-none">
              ${translatedText.replace(/\n/g, '<br/>')}
            </article>
            <footer class="mt-12 pt-8 border-t border-slate-100 text-center text-slate-400 text-xs">
              Được dịch bởi Gemini AI - ${new Date().toLocaleString()}
            </footer>
          </div>
        </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const openOriginal = () => {
    if (urlInput) window.open(urlInput, '_blank');
  };

  const swapLanguages = () => {
    if (sourceLang === Language.AUTO) return;
    const temp = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(temp);
    if (inputMode === InputMode.TEXT) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const clearAll = () => {
    setSourceText('');
    setUrlInput('');
    setTranslatedText('');
    setCurrentSources([]);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <i className="fas fa-language text-xl"></i>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Dịch & Biên tập</h1>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-widest">Powered by Gemini 3</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors relative"
            title="Lịch sử"
          >
            <i className="fas fa-history text-lg"></i>
            {history.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full border-2 border-white"></span>
            )}
          </button>
          <div className="h-6 w-px bg-slate-200"></div>
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200">
            <i className="fas fa-user-circle"></i>
            <span>Tài khoản</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        
        {/* Input Mode Selector */}
        <div className="flex items-center justify-center">
          <div className="bg-slate-100 p-1 rounded-xl flex gap-1">
            <button 
              onClick={() => setInputMode(InputMode.TEXT)}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${inputMode === InputMode.TEXT ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <i className="fas fa-align-left mr-2"></i> Văn bản
            </button>
            <button 
              onClick={() => setInputMode(InputMode.URL)}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${inputMode === InputMode.URL ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <i className="fas fa-link mr-2"></i> Trang web
            </button>
          </div>
        </div>

        <section className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center gap-6 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <LanguageSelector 
              label="Từ"
              value={sourceLang} 
              onChange={setSourceLang} 
              options={Object.values(Language)} 
            />
            
            <button 
              onClick={swapLanguages}
              disabled={sourceLang === Language.AUTO}
              className={`p-2 rounded-full border border-slate-200 text-slate-400 transition-all ${sourceLang !== Language.AUTO ? 'hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200' : 'opacity-50 cursor-not-allowed'}`}
            >
              <i className="fas fa-exchange-alt"></i>
            </button>

            <LanguageSelector 
              label="Sang"
              value={targetLang} 
              onChange={setTargetLang} 
              options={Object.values(Language).filter(l => l !== Language.AUTO)} 
            />
          </div>

          <div className="flex flex-col gap-1 w-full md:w-auto">
             <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phong cách</span>
             <EditModeSelector currentMode={editMode} onModeChange={setEditMode} />
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Box */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-3xl blur opacity-10 group-focus-within:opacity-25 transition duration-500"></div>
            <div className="relative bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden flex flex-col h-[450px]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-sm font-semibold text-slate-600">
                  {inputMode === InputMode.TEXT ? 'Nội dung nguồn' : 'Liên kết website'}
                </span>
                <button onClick={clearAll} className="text-xs text-slate-400 hover:text-red-500 font-medium">Xóa hết</button>
              </div>
              
              <div className="flex-1 flex flex-col">
                {inputMode === InputMode.TEXT ? (
                  <textarea
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    placeholder="Nhập nội dung cần dịch hoặc biên tập..."
                    className="flex-1 w-full p-6 text-lg text-slate-800 placeholder:text-slate-300 focus:outline-none resize-none bg-transparent"
                  />
                ) : (
                  <div className="flex-1 p-6 flex flex-col items-center justify-center gap-6">
                    <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 mb-2">
                       <i className="fas fa-globe text-2xl"></i>
                    </div>
                    <div className="w-full max-w-md space-y-3">
                      <div className="relative">
                        <input
                          type="url"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com"
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-700 font-medium"
                        />
                        <i className="fas fa-link absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"></i>
                      </div>
                      <div className="flex justify-center">
                        <button 
                          onClick={openOriginal}
                          disabled={!urlInput}
                          className="text-xs font-bold text-slate-400 hover:text-indigo-600 flex items-center gap-2 transition-colors disabled:opacity-30"
                        >
                          <i className="fas fa-external-link-alt"></i>
                          Xem trang gốc
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
                      AI sẽ truy cập và chuyển đổi toàn bộ nội dung của trang web sang ngôn ngữ bạn chọn.
                    </p>
                  </div>
                )}
              </div>

              <div className="px-6 py-4 flex items-center justify-between text-slate-400 bg-white">
                <span className="text-xs font-medium">
                  {inputMode === InputMode.TEXT ? `${sourceText.length} ký tự` : 'Website Translation Mode'}
                </span>
                <div className="flex items-center gap-3">
                  {inputMode === InputMode.TEXT && (
                    <button onClick={() => copyToClipboard(sourceText)} className="hover:text-indigo-600 transition-colors" title="Sao chép">
                      <i className="far fa-copy"></i>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Output Box */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-indigo-500 rounded-3xl blur opacity-10 group-focus-within:opacity-25 transition duration-500"></div>
            <div className="relative bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden flex flex-col h-[450px]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="text-sm font-semibold text-slate-600">Kết quả xử lý</span>
                <div className="flex items-center gap-4">
                  {translatedText && (
                    <button 
                      onClick={openInNewTab}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5"
                    >
                      <i className="fas fa-window-restore"></i>
                      <span>Tab mới</span>
                    </button>
                  )}
                  {isTranslating && (
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex-1 w-full p-6 text-lg text-slate-800 bg-transparent overflow-y-auto whitespace-pre-wrap">
                {translatedText ? (
                  <div className="prose prose-slate prose-indigo max-w-none">
                    {translatedText}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                    <i className="fas fa-magic text-3xl opacity-20"></i>
                    <span className="italic text-sm">Chờ nhận nội dung xử lý...</span>
                  </div>
                )}
              </div>

              {currentSources.length > 0 && (
                <div className="px-6 py-3 bg-slate-50 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Nguồn trích dẫn:</span>
                  <div className="flex flex-wrap gap-2">
                    {currentSources.map((source, idx) => (
                      <a 
                        key={idx} 
                        href={source.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-indigo-600 hover:underline flex items-center gap-1 bg-white px-2 py-1 rounded border border-indigo-100 shadow-sm"
                      >
                        <i className="fas fa-external-link-alt text-[10px]"></i>
                        {source.title || 'Nguồn gốc'}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-6 py-4 flex items-center justify-between text-slate-400 bg-white">
                 <span className="text-xs font-medium">{translatedText.length} ký tự</span>
                 <div className="flex items-center gap-4">
                  <button onClick={() => copyToClipboard(translatedText)} className="hover:text-indigo-600 transition-colors" title="Sao chép">
                    <i className="far fa-copy text-lg"></i>
                  </button>
                  <button className="hover:text-indigo-600 transition-colors" title="Đọc văn bản">
                    <i className="fas fa-volume-up text-lg"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex justify-center pt-4">
          <button 
            onClick={handleTranslate}
            disabled={isTranslating || (inputMode === InputMode.TEXT ? !sourceText.trim() : !urlInput.trim())}
            className={`px-12 py-5 rounded-2xl text-lg font-bold flex items-center gap-4 transition-all shadow-2xl ${
              isTranslating || (inputMode === InputMode.TEXT ? !sourceText.trim() : !urlInput.trim())
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-1 active:scale-95 shadow-indigo-200'
            }`}
          >
            {isTranslating ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                <span>Đang xử lý {inputMode === InputMode.URL ? 'website' : 'văn bản'}...</span>
              </>
            ) : (
              <>
                <i className={inputMode === InputMode.TEXT ? 'fas fa-magic' : 'fas fa-globe'}></i>
                <span>{inputMode === InputMode.TEXT ? 'Dịch và Biên tập' : 'Dịch website'}</span>
              </>
            )}
          </button>
        </div>

        {showHistory && (
          <section className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl animate-in slide-in-from-bottom-4 duration-500">
             <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                   <i className="fas fa-history text-indigo-500"></i>
                   Lịch sử gần đây
                </h3>
                <button 
                  onClick={() => setHistory([])}
                  className="text-xs text-slate-400 hover:text-red-500 font-semibold"
                >
                  Xóa tất cả
                </button>
             </div>
             
             {history.length === 0 ? (
               <div className="text-center py-12">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                    <i className="fas fa-folder-open text-2xl"></i>
                  </div>
                  <p className="text-slate-400 font-medium">Chưa có lịch sử dịch thuật</p>
               </div>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {history.map((item) => (
                   <div key={item.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:border-indigo-100 hover:bg-indigo-50/20 transition-all cursor-pointer group" onClick={() => {
                     if (item.originalText.startsWith('http')) {
                        setInputMode(InputMode.URL);
                        setUrlInput(item.originalText);
                     } else {
                        setInputMode(InputMode.TEXT);
                        setSourceText(item.originalText);
                     }
                     setTranslatedText(item.translatedText);
                     setCurrentSources(item.sources || []);
                   }}>
                     <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {new Date(item.timestamp).toLocaleString('vi-VN')}
                        </span>
                        <div className="flex items-center gap-2">
                          {item.originalText.startsWith('http') && <i className="fas fa-link text-[10px] text-indigo-400"></i>}
                          <i className="fas fa-arrow-right text-slate-300 group-hover:text-indigo-400 transition-colors"></i>
                        </div>
                     </div>
                     <p className="text-sm text-slate-600 line-clamp-1 mb-2 italic">"{item.originalText}"</p>
                     <p className="text-sm text-slate-900 font-medium line-clamp-2">{item.translatedText}</p>
                   </div>
                 ))}
               </div>
             )}
          </section>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 px-6 py-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
           <div className="text-slate-400 text-sm">
             © 2024 Dịch & Biên tập. Toàn bộ bản quyền được bảo lưu.
           </div>
           <div className="flex items-center gap-8">
             <a href="#" className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">Bảo mật</a>
             <a href="#" className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">Điều khoản</a>
             <a href="#" className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">Liên hệ</a>
           </div>
           <div className="flex items-center gap-4">
              <a href="#" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                <i className="fab fa-facebook-f"></i>
              </a>
              <a href="#" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                <i className="fab fa-twitter"></i>
              </a>
              <a href="#" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                <i className="fab fa-github"></i>
              </a>
           </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
