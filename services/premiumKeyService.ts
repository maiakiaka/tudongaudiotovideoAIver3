// src/services/premiumKeyService.ts
import { db } from '../firebaseConfig';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

const PREMIUM_KEYS_COLLECTION = 'premium_keys';

// Hàm lấy Fingerprint (Mã máy/Trình duyệt duy nhất)
export async function getDeviceFingerprint(): Promise<string> {
  const fp = await FingerprintJS.load();
  const result = await fp.get();
  return result.visitorId;
}

// MỚI: Hàm lấy địa chỉ IP công khai của người dùng
export async function getPublicIP(): Promise<string> {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    console.warn("Không lấy được IP:", error);
    return "unknown-ip"; // Trả về text này nếu bị chặn
  }
}

export interface PremiumStatus {
  isActive: boolean;
  expiresAt: string | null;
  message: string;
}

function saveLocalPremiumData(keyId: string, expiresAt: string | null) {
  const data = { keyId, expiresAt, savedAt: Date.now() };
  localStorage.setItem('veo3_premium', btoa(JSON.stringify(data)));
}

function loadLocalPremiumData() {
  try {
    const encrypted = localStorage.getItem('veo3_premium');
    return encrypted ? JSON.parse(atob(encrypted)) : null;
  } catch { return null; }
}

export async function activatePremiumKey(activationCode: string): Promise<PremiumStatus> {
  try {
    // 1. Lấy thông tin máy và mạng
    const deviceHash = await getDeviceFingerprint(); // Mã định danh máy
    const ipAddress = await getPublicIP();           // Địa chỉ IP
    const userAgent = navigator.userAgent;           // Thông tin trình duyệt

    const keyDocRef = doc(db, PREMIUM_KEYS_COLLECTION, activationCode);
    const keyDoc = await getDoc(keyDocRef);
    
    if (!keyDoc.exists()) {
      return { isActive: false, expiresAt: null, message: 'Mã kích hoạt không tồn tại.' };
    }
    
    const keyData = keyDoc.data();
    
    // 2. Logic "Gắn chết" Key với máy đầu tiên kích hoạt
    if (keyData.isActivated && keyData.deviceHash !== deviceHash) {
      // Nếu Key đã kích hoạt nhưng mã máy khác mã máy hiện tại -> Chặn
      return { isActive: false, expiresAt: null, message: 'Mã này đã bị gắn chặt với thiết bị khác.' };
    }
    
    // 3. Nếu chưa kích hoạt -> Tiến hành kích hoạt và lưu thông tin
    if (!keyData.isActivated) {
      await updateDoc(keyDocRef, {
        isActivated: true,
        deviceHash: deviceHash, // Lưu mã máy để khóa
        ipAddress: ipAddress,   // MỚI: Lưu IP
        userAgent: userAgent,   // MỚI: Lưu trình duyệt
        activatedAt: Timestamp.now(),
        lastAccessedAt: Timestamp.now()
      });
    } else {
        // Nếu là chủ sở hữu quay lại -> Cập nhật thời gian truy cập
        await updateDoc(keyDocRef, {
            lastAccessedAt: Timestamp.now(),
            lastIpAddress: ipAddress // Cập nhật IP mới nhất nếu họ đổi mạng
        });
    }

    if (keyData.expiresAt && keyData.expiresAt.toDate() < new Date()) {
      return { isActive: false, expiresAt: null, message: 'Mã kích hoạt đã hết hạn.' };
    }
    
    const expiresAtStr = keyData.expiresAt ? keyData.expiresAt.toDate().toISOString() : 'lifetime';
    saveLocalPremiumData(activationCode, expiresAtStr);
    
    return { isActive: true, expiresAt: expiresAtStr, message: 'Kích hoạt thành công!' };
    
  } catch (error) {
    console.error(error);
    return { isActive: false, expiresAt: null, message: 'Lỗi kết nối. Vui lòng kiểm tra mạng.' };
  }
}

export async function verifyPremiumKey(): Promise<PremiumStatus> {
  const localData = loadLocalPremiumData();
  if (!localData) return { isActive: false, expiresAt: null, message: 'Chưa kích hoạt' };

  if (localData.expiresAt !== 'lifetime' && new Date(localData.expiresAt) < new Date()) {
    localStorage.removeItem('veo3_premium');
    return { isActive: false, expiresAt: null, message: 'Key đã hết hạn' };
  }

  const lastCheck = localStorage.getItem('veo3_last_verify');
  if (lastCheck && (Date.now() - parseInt(lastCheck)) < 3600000) { 
     return { isActive: true, expiresAt: localData.expiresAt, message: 'Premium (Cache)' };
  }

  try {
     const deviceHash = await getDeviceFingerprint();
     const keyDocRef = doc(db, PREMIUM_KEYS_COLLECTION, localData.keyId);
     const keyDoc = await getDoc(keyDocRef);

     // Kiểm tra khớp mã máy
     if(keyDoc.exists() && keyDoc.data().deviceHash === deviceHash) {
        localStorage.setItem('veo3_last_verify', Date.now().toString());
        return { isActive: true, expiresAt: localData.expiresAt, message: 'Premium Active' };
     } else {
        localStorage.removeItem('veo3_premium');
        return { isActive: false, expiresAt: null, message: 'Key bị hủy hoặc sai thiết bị' };
     }
  } catch (e) {
      return { isActive: true, expiresAt: localData.expiresAt, message: 'Offline Mode' };
  }
}