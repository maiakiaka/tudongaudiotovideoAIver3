import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Thông tin cấu hình từ file bạn gửi
const firebaseConfig = {
  apiKey: "AIzaSyATzf05qAGYYyING3IoSjqQ-RqC9OStYL8",
  authDomain: "dongboaudio2video.firebaseapp.com",
  projectId: "dongboaudio2video",
  storageBucket: "dongboaudio2video.firebasestorage.app",
  messagingSenderId: "645762351762",
  appId: "1:645762351762:web:c7aa2d72990af3550b5c4b",
  measurementId: "G-44J810ST7M"
};

// Khởi tạo kết nối
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);