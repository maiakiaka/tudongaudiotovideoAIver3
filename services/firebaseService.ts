// src/services/firebaseService.ts
import { db } from '../firebaseConfig';
import { collection, query, where, getDocs, addDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { getDeviceFingerprint, getPublicIP } from './premiumKeyService'; // Import hàm lấy IP mới thêm

const COLLECTION_NAME = 'trial_users';
const TRIAL_LIMIT_MINUTES = 180; // 3 Tiếng dùng thử

export interface TrialStatusResult {
  allowed: boolean;
  remainingMinutes: number;
  reason?: 'expired' | 'new' | 'active';
}

export const checkAndRegisterTrial = async (): Promise<TrialStatusResult> => {
  try {
    const fingerprint = await getDeviceFingerprint();
    const ipAddress = await getPublicIP(); // MỚI: Lấy IP

    const trialCollection = collection(db, COLLECTION_NAME);
    const q = query(trialCollection, where("fingerprint", "==", fingerprint));
    const snapshot = await getDocs(q);
    const now = Timestamp.now();

    if (!snapshot.empty) {
      const userDoc = snapshot.docs[0];
      const data = userDoc.data();
      const firstAccess = data.firstAccess.toDate();
      const elapsedMinutes = (now.toMillis() - firstAccess.getTime()) / (1000 * 60);
      const remaining = Math.max(0, TRIAL_LIMIT_MINUTES - elapsedMinutes);

      // Cập nhật lần truy cập cuối cùng và IP mới nhất
      await updateDoc(userDoc.ref, { 
          lastAccess: now, 
          remainingMinutes: remaining,
          lastIpAddress: ipAddress // Lưu IP lần truy cập này
      });

      if (remaining <= 0) return { allowed: false, remainingMinutes: 0, reason: 'expired' };
      return { allowed: true, remainingMinutes: remaining, reason: 'active' };

    } else {
      // Tạo user mới kèm thông tin chi tiết
      await addDoc(trialCollection, {
        fingerprint,
        ipAddress: ipAddress,    // Lưu IP đăng ký
        userAgent: navigator.userAgent, // Lưu trình duyệt
        firstAccess: now,
        lastAccess: now,
        remainingMinutes: TRIAL_LIMIT_MINUTES,
        deviceInfo: navigator.userAgent // Giữ lại trường cũ để tương thích
      });
      return { allowed: true, remainingMinutes: TRIAL_LIMIT_MINUTES, reason: 'new' };
    }
  } catch (error) {
    console.error(error);
    // Nếu lỗi mạng vẫn cho dùng thử tạm thời (fail-safe)
    return { allowed: true, remainingMinutes: 60, reason: 'active' }; 
  }
};