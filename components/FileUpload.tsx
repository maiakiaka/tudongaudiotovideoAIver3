import React, { useCallback, useState } from 'react';
import { AppStatus } from '../types';

interface FileUploadProps {
  onFileSelect: (file: File, duration: number) => void;
  status: AppStatus;
  progress?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, status, progress }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      validateAndUpload(files[0]);
    }
  }, [onFileSelect]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndUpload(e.target.files[0]);
    }
  };

  const validateAndUpload = (file: File) => {
    if (file.type.startsWith('audio/') || file.type.startsWith('video/')) {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      
      audio.onloadedmetadata = () => {
        window.URL.revokeObjectURL(audio.src);
        // duration is in seconds
        onFileSelect(file, audio.duration);
      };

      audio.onerror = () => {
        window.URL.revokeObjectURL(audio.src);
        alert("Could not read audio file metadata. Please try another file.");
      };

      audio.src = URL.createObjectURL(file);
    } else {
      alert("Please upload a valid audio or video file.");
    }
  };

  const isDisabled = status === AppStatus.ANALYZING || status === AppStatus.UPLOADING;

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 ${
        isDragging
          ? 'border-indigo-500 bg-indigo-500/10'
          : 'border-gray-700 bg-gray-800/50 hover:border-gray-500'
      } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onDragOver={!isDisabled ? handleDragOver : undefined}
      onDragLeave={!isDisabled ? handleDragLeave : undefined}
      onDrop={!isDisabled ? handleDrop : undefined}
    >
      <input
        type="file"
        accept="audio/*,video/*"
        onChange={handleInputChange}
        disabled={isDisabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className={`p-4 rounded-full bg-gray-700 ${status === AppStatus.ANALYZING ? 'animate-pulse' : ''}`}>
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-400">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
          </svg>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold text-white">
            {status === AppStatus.ANALYZING ? 'Analyzing...' : 'Upload Audio File'}
          </h3>
          <p className="text-sm text-gray-400 mt-1">
            {status === AppStatus.ANALYZING 
              ? (progress || 'AI is directing the scene...') 
              : 'Drag & drop or click to browse (MP3, WAV, M4A)'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;