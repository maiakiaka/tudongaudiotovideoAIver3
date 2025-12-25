
import React, { useState } from 'react';
import { VeoSegment } from '../types';

interface SegmentCardProps {
  segment: VeoSegment;
}

const SegmentCard: React.FC<SegmentCardProps> = ({ segment }) => {
  const [currentPrompt, setCurrentPrompt] = useState(segment.veo_prompt);
  const [isEditing, setIsEditing] = useState(false);
  const [jsonCopied, setJsonCopied] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const currentJsonData = {
    ...segment,
    veo_prompt: currentPrompt
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(currentJsonData, null, 2));
    setJsonCopied(true);
    setTimeout(() => setJsonCopied(false), 2000);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(currentPrompt);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 2000);
  };

  return (
    <div className="bg-gray-800/80 border border-gray-700 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm transition-all hover:border-indigo-500/50">
      {/* Header */}
      <div className="bg-gray-900/50 px-6 py-4 border-b border-gray-700 flex flex-col sm:flex-row gap-4">
        <div className="flex items-start space-x-3 min-w-fit">
          <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded">
            #{segment.id}
          </span>
          <span className="text-indigo-300 font-mono text-sm font-semibold whitespace-nowrap">
            {segment.time_start} - {segment.time_end}
          </span>
        </div>
        
        <div className="flex-grow space-y-2 border-l border-gray-700 pl-0 sm:pl-4 ml-0 sm:ml-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
            <span className="text-xs text-gray-500 font-medium uppercase tracking-wide min-w-[80px]">Original:</span>
            <span className="text-sm text-gray-300 italic">
              "{segment.transcript}"
            </span>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
            <span className="text-xs text-indigo-400 font-medium uppercase tracking-wide min-w-[80px]">VN Meaning:</span>
            <span className="text-sm text-white">
              {segment.transcript_vi}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:divide-x divide-gray-700">
        
        {/* Left Column: JSON Data */}
        <div className="p-6 flex flex-col h-full">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-gray-300 font-medium text-sm uppercase tracking-wider">JSON Structure</h4>
            <button
              onClick={handleCopyJson}
              className={`text-xs px-3 py-1.5 rounded transition-colors flex items-center space-x-1 ${
                jsonCopied 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {jsonCopied ? (
                <><span>Copied</span></>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5" />
                  </svg>
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
          <div className="relative flex-grow group">
            <pre className="text-xs text-green-400 font-mono bg-gray-950 p-4 rounded-lg overflow-x-auto h-full min-h-[160px] border border-gray-800">
              {JSON.stringify(currentJsonData, null, 2)}
            </pre>
          </div>
        </div>

        {/* Right Column: Veo Prompt */}
        <div className="p-6 flex flex-col h-full bg-gray-800/30">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-indigo-300 font-medium text-sm uppercase tracking-wider flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M3.25 4A2.25 2.25 0 0 0 1 6.25v7.5A2.25 2.25 0 0 0 3.25 16h7.5A2.25 2.25 0 0 0 13 13.75v-7.5A2.25 2.25 0 0 0 10.75 4h-7.5ZM19 4.75a.75.75 0 0 0-1.28-.53l-3 3a.75.75 0 0 0-.22.53v4.5c0 .199.079.39.22.53l3 3a.75.75 0 0 0 1.28-.53V4.75Z" />
              </svg>
              Veo3.1 Prompt
            </h4>
            <div className="flex space-x-2">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="text-xs px-3 py-1.5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors flex items-center space-x-1"
              >
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                </svg>
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </button>
              <button
                onClick={handleCopyPrompt}
                className={`text-xs px-3 py-1.5 rounded transition-colors flex items-center space-x-1 ${
                  promptCopied 
                    ? 'bg-indigo-500/20 text-indigo-400' 
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {promptCopied ? (
                   <span>Copied</span>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5" />
                    </svg>
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-grow">
            {isEditing ? (
              <textarea
                value={currentPrompt}
                onChange={(e) => setCurrentPrompt(e.target.value)}
                className="w-full h-full min-h-[160px] bg-gray-900 border border-indigo-500/50 rounded-lg p-3 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            ) : (
              <div className="bg-gradient-to-br from-indigo-900/20 to-purple-900/10 border border-indigo-500/20 rounded-lg p-4 h-full min-h-[160px] flex items-center">
                 <p className="text-sm text-gray-200 leading-relaxed font-light">
                   {currentPrompt}
                 </p>
              </div>
            )}
          </div>
          
          <div className="mt-4 pt-3 border-t border-gray-700/50">
             <p className="text-xs text-gray-500">
               <span className="font-semibold text-gray-400">VN Desc:</span> {segment.visual_description_vi}
             </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SegmentCard;