import React, { useState, useRef, useEffect } from 'react';
import { VeoSegment, AppStatus } from './types';
import FileUpload from './components/FileUpload';
import SegmentCard from './components/SegmentCard';
import { analyzeAudioChunk } from './services/geminiService';
import { checkAndRegisterTrial } from './services/firebaseService';
import { activatePremiumKey, verifyPremiumKey } from './services/premiumKeyService';

const CHUNK_DURATION = 120;

// Component Màn hình khóa (Giữ nguyên)
const LockScreen = ({ onActivate }: { onActivate: (key: string) => Promise<boolean> }) => {
    const [inputKey, setInputKey] = useState('');
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState('');

    const handleUnlock = async () => {
        setLoading(true);
        const success = await onActivate(inputKey);
        setLoading(false);
        if (!success) setMsg('Key không đúng hoặc đã hết hạn.');
    };

    return (
        <div className="fixed inset-0 z-[100] bg-gray-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 text-center">
            <div className="bg-gray-900 border border-red-500/30 p-8 rounded-2xl shadow-2xl max-w-md w-full">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-red-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Hết thời gian dùng thử</h2>
                <p className="text-gray-400 mb-6">Bạn đã hết 3 giờ dùng thử miễn phí.<br/>Vui lòng nhập Premium Key để tiếp tục.</p>
                <div className="bg-gray-800/50 rounded-lg p-4 mb-6 text-left text-sm border border-gray-700">
                    <p className="text-indigo-400 font-semibold mb-1">Liên hệ mua Key:</p>
                    <p className="text-gray-300">👨‍💻 Tác giả: <span className="text-white">Mạnh Hùng (Thiên Bình)</span></p>
                    <p className="text-gray-300">📞 Zalo/SĐT: <span className="text-white">0901.333.929</span></p>
                    <a href="https://www.facebook.com/thien.binh.893430" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline block mt-1">Facebook: Thiên Bình</a>
                </div>
                <div className="space-y-3">
                    <input type="text" value={inputKey} onChange={(e) => setInputKey(e.target.value)} placeholder="Nhập mã kích hoạt..." className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"/>
                    {msg && <p className="text-red-400 text-sm">{msg}</p>}
                    <button onClick={handleUnlock} disabled={loading || !inputKey} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-all disabled:opacity-50">{loading ? 'Đang kiểm tra...' : 'Kích hoạt'}</button>
                </div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [segments, setSegments] = useState<VeoSegment[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progressText, setProgressText] = useState<string>('');
  
  // 1. Tự động lấy Key từ Local Storage khi khởi động
  const [userGeminiKey, setUserGeminiKey] = useState(() => {
      return localStorage.getItem('saved_gemini_key') || ''; 
  });

  const [isPremium, setIsPremium] = useState(false);
  const [trialMinutes, setTrialMinutes] = useState<number | null>(null);
  const [premiumInput, setPremiumInput] = useState('');
  const abortRef = useRef<boolean>(false);

  // 2. Logic lưu Key mỗi khi người dùng nhập
  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newKey = e.target.value;
      setUserGeminiKey(newKey);
      localStorage.setItem('saved_gemini_key', newKey);
  };

  useEffect(() => {
    const initAuth = async () => {
        const premStatus = await verifyPremiumKey();
        if (premStatus.isActive) {
            setIsPremium(true);
            setTrialMinutes(null);
        } else {
            const trialStatus = await checkAndRegisterTrial();
            if (trialStatus.allowed) {
                setTrialMinutes(Math.floor(trialStatus.remainingMinutes));
            } else {
                setTrialMinutes(0);
                setStatus(AppStatus.LOCKED);
            }
        }
    };
    initAuth();
  }, []);

  // 3. Logic đếm ngược thời gian dùng thử (Real-time Timer)
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (!isPremium && trialMinutes !== null && trialMinutes > 0) {
        interval = setInterval(() => {
            setTrialMinutes((prev) => {
                if (prev === null) return null;
                const newValue = prev - 1;
                // Nếu về 0 thì khóa luôn
                if (newValue <= 0) {
                    setStatus(AppStatus.LOCKED);
                    return 0;
                }
                return newValue;
            });
        }, 60000); // Chạy mỗi 60 giây (1 phút)
    }

    return () => {
        if (interval) clearInterval(interval);
    };
  }, [isPremium, trialMinutes]);


  const handleActivate = async (key: string): Promise<boolean> => {
      const result = await activatePremiumKey(key);
      if (result.isActive) {
          setIsPremium(true);
          setStatus(AppStatus.IDLE);
          alert(result.message);
          return true;
      }
      return false;
  };

  const handleFileSelect = async (file: File, duration: number) => {
    if (!userGeminiKey) {
        alert("Vui lòng nhập Gemini API Key trên thanh công cụ!");
        return;
    }
    setFileName(file.name);
    setStatus(AppStatus.ANALYZING);
    setErrorMsg(null);
    setSegments([]);
    setProgressText('Initializing analysis...');
    abortRef.current = false;

    const totalChunks = Math.ceil(duration / CHUNK_DURATION);
    let previousContext = "";
    let nextId = 1;

    try {
      for (let i = 0; i < totalChunks; i++) {
        if (abortRef.current) break;
        const startSeconds = i * CHUNK_DURATION;
        const endSeconds = Math.min((i + 1) * CHUNK_DURATION, duration);
        const currentChunkDisplay = i + 1;
        setProgressText(`Analyzing part ${currentChunkDisplay}/${totalChunks} (${formatTime(startSeconds)} - ${formatTime(endSeconds)})...`);

        const newSegments = await analyzeAudioChunk(
            userGeminiKey,
            file, 
            startSeconds, 
            endSeconds, 
            previousContext, 
            nextId
        );
        if (newSegments && newSegments.length > 0) {
          setSegments(prev => [...prev, ...newSegments]);
          const lastSegment = newSegments[newSegments.length - 1];
          previousContext = `End of previous part (${lastSegment.time_end}). Visual: ${lastSegment.visual_description_vi}. Last Scene Prompt: ${lastSegment.veo_prompt}`;
          nextId = lastSegment.id + 1;
        }
      }
      if (!abortRef.current) { setStatus(AppStatus.COMPLETED); setProgressText(''); }
    } catch (error) {
      console.error(error);
      setErrorMsg("Error analyzing audio. Please check your API Key.");
      setStatus(AppStatus.ERROR);
    }
  };

  const handleDownloadPrompts = () => {
    if (segments.length === 0) return;
    const textContent = segments.map(segment => segment.veo_prompt).join('\n\n');
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const baseName = fileName ? fileName.substring(0, fileName.lastIndexOf('.')) : 'veo_prompts';
    a.download = `${baseName}_prompts.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&q=80&w=1920&grayscale=true&blur=4')] bg-cover bg-fixed bg-center">
      {status === AppStatus.LOCKED && !isPremium && <LockScreen onActivate={handleActivate} />}
      <div className="min-h-screen bg-gray-950/90 backdrop-blur-md overflow-y-auto">
        <header className="sticky top-0 z-40 bg-gray-950/80 backdrop-blur-lg border-b border-gray-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-white"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" /></svg>
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">Veo3.1 Director AI</h1>
                <div className="flex items-center gap-2">
                    {isPremium ? (
                        <span className="text-[10px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded border border-yellow-500/30 font-bold">PREMIUM</span>
                    ) : (
                        <span className="text-[10px] bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded border border-gray-600">
                            {/* Hiển thị đếm ngược thời gian */}
                            TRIAL: {trialMinutes !== null ? trialMinutes : '...'} mins left
                        </span>
                    )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
                {/* Ô nhập Key đã cập nhật */}
                <input 
                    type="password" 
                    value={userGeminiKey} 
                    onChange={handleKeyChange} // Dùng hàm xử lý mới
                    placeholder="Nhập Gemini API Key..." 
                    className="bg-gray-900 border border-gray-700 text-white text-xs rounded-md px-3 py-2 w-full sm:w-64 focus:ring-1 focus:ring-indigo-500 outline-none"
                />
                {!isPremium && (
                    <div className="flex gap-1">
                        <input type="text" value={premiumInput} onChange={(e) => setPremiumInput(e.target.value)} placeholder="Mã Premium" className="bg-gray-900 border border-gray-700 text-white text-xs rounded-l-md px-2 py-2 w-28 focus:outline-none"/>
                        <button onClick={() => handleActivate(premiumInput)} className="bg-yellow-600 hover:bg-yellow-700 text-white text-xs px-3 py-2 rounded-r-md font-bold">Kích hoạt</button>
                    </div>
                )}
            </div>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold text-white mb-3">Audio to Cinematic Video Prompts</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">Tải lên file ghi âm. AI Đạo diễn sẽ phân tích và chuyển đổi linh hoạt giữa cảnh Quay thật (Live Action) và hoạt hình Y khoa 3D (Medical Animation).</p>
          </div>
          <div className="mb-8">
            <FileUpload onFileSelect={handleFileSelect} status={status} progress={progressText} />
            {fileName && status !== AppStatus.IDLE && (<div className="mt-2 text-center text-sm text-gray-500">Đang xử lý file: <span className="text-indigo-400">{fileName}</span></div>)}
            {errorMsg && (<div className="mt-4 p-4 bg-red-900/30 border border-red-700 rounded-lg text-red-200 text-center text-sm">{errorMsg}</div>)}
          </div>
          {status === AppStatus.COMPLETED && (
            <div className="mb-12 p-4 bg-green-500/10 border border-green-500/30 rounded-xl flex items-center justify-center space-x-3 text-green-400 animate-fade-in shadow-[0_0_20px_rgba(34,197,94,0.1)]">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
              <span className="text-lg font-medium">Hoàn tất! Prompts đã sẵn sàng.</span>
            </div>
          )}
          {segments.length > 0 && (
            <div className="space-y-8 animate-fade-in-up">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-800 pb-4 gap-4">
                 <div className="flex items-center space-x-3"><h3 className="text-xl font-semibold text-white">Kết quả ({segments.length})</h3><span className="text-xs bg-gray-800 text-gray-400 py-1 px-3 rounded-full border border-gray-700">Mode: Dynamic (Live/3D)</span></div>
                 <button onClick={handleDownloadPrompts} disabled={status !== AppStatus.COMPLETED} className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg ${status === AppStatus.COMPLETED ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20' : 'bg-gray-700 text-gray-400 cursor-not-allowed opacity-50'}`}><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg><span>Tải về tất cả (.txt)</span></button>
              </div>
              <div className="flex flex-col space-y-8">{segments.map((segment) => (<SegmentCard key={segment.id} segment={segment} />))}</div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
export default App;