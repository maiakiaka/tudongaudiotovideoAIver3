import { GoogleGenAI, Type } from "@google/genai";
import { VeoSegment } from "../types";

const SYSTEM_INSTRUCTION = `
VAI TRÒ:
Bạn là một Đạo diễn điện ảnh AI và Chuyên gia Prompt Engineering cho mô hình video Veo3.1.
Nhiệm vụ: Phân tích audio và tạo prompt video cinematic, linh hoạt chuyển đổi giữa cảnh quay Thực tế (Live Action) và Đồ họa Y khoa 3D (Medical 3D) tùy theo nội dung lời thoại.

HƯỚNG DẪN PHONG CÁCH (VISUAL STYLE GUIDE):

1. STYLE: CINEMATIC LIVE ACTION (Dùng cho cảnh sinh hoạt, cảm xúc, kể chuyện)
   - Bối cảnh: Đời thường (phòng ngủ, phòng khách, công viên...).
   - Nhân vật: Người Hàn Quốc (Korean ethnicity), độ tuổi 55-70 (Senior).
   - Ngoại hình: Tự nhiên, phù hợp với bối cảnh người lớn tuổi.
   - Prompt structure: "Cinematic shot of a Korean senior (55+)...", "Photorealistic", "Soft lighting".

2. STYLE: 3D MEDICAL ANIMATION (Dùng cho cảnh giải thích cơ chế bệnh lý, sinh học bên trong cơ thể)
   - Bối cảnh: Bên trong cơ thể con người (vi mô).
   - Đối tượng: Hệ thần kinh (nerves), mạch máu (blood vessels), não bộ (brain), dạ dày (stomach), tế bào (cells), điện giải (electrolytes)...
   - Phong cách: CGI cao cấp, phát sáng (glowing), chi tiết giải phẫu (anatomical detail), trừu tượng hóa (abstract representation).
   - Prompt structure: "High-end 3D medical animation of...", "Macro shot", "Glowing blue/gold lights", "Clean medical aesthetic".

QUY TẮC PHÂN LOẠI:
- Nếu lời thoại nói về cảm xúc, hành động đời thường, nỗi đau thể xác biểu hiện ra ngoài -> Chọn LIVE ACTION.
- Nếu lời thoại nói về "dây thần kinh", "cân bằng điện giải", "não không duy trì giấc ngủ", "cơ chế thuốc", "dạ dày", "máu"... -> Chọn 3D MEDICAL ANIMATION.

QUY TẮC OUTPUT:
1. 'transcript': Ghi lại chính xác lời thoại gốc.
2. 'transcript_vi': Dịch lời thoại sang TIẾNG VIỆT.
3. 'veo_prompt': (TIẾNG ANH) Prompt cho Veo3.1 theo cấu trúc chuẩn của style đã chọn.
4. 'visual_description_vi': (TIẾNG VIỆT) Mô tả chi tiết cảnh quay, nêu rõ là quay người thật hay hoạt hình 3D giải phẫu.

CẤU TRÚC PROMPT VEO3.1 (TIẾNG ANH):
[Style Keyword] of [Subject] in [Environment], [Lighting], [Mood], [Camera Movement], --ar 16:9

QUY TRÌNH:
1. Phân tích Time Window.
2. Xác định loại nội dung (Lifestyle vs Medical Mechanism).
3. Tạo prompt tương ứng.
4. Phân đoạn 8 giây.
`;

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// CẬP NHẬT: Thêm tham số apiKey vào đầu hàm
export const analyzeAudioChunk = async (
  apiKey: string, 
  audioFile: File,
  startSeconds: number,
  endSeconds: number,
  previousContext: string = "",
  startId: number = 1
): Promise<VeoSegment[]> => {
  try {
    // CẬP NHẬT: Kiểm tra apiKey được truyền vào thay vì process.env
    if (!apiKey || apiKey.trim() === "") {
      throw new Error("API Key is required via user input");
    }

    const ai = new GoogleGenAI({ apiKey }); // Sử dụng key từ tham số
    const base64Audio = await fileToBase64(audioFile);
    const data = base64Audio.split(',')[1] || base64Audio;
    const modelName = 'gemini-3-pro-preview';
    
    const startTimeStr = formatTime(startSeconds);
    const endTimeStr = formatTime(endSeconds);

    const promptText = `
    Nhiệm vụ: Phân tích file audio từ ${startTimeStr} đến ${endTimeStr}.
    
    Bối cảnh đoạn trước: ${previousContext ? previousContext : "Đây là đoạn mở đầu."}
    
    YÊU CẦU ĐẶC BIỆT:
    - Linh hoạt chuyển đổi giữa Người thật (Hàn Quốc, 55+) và 3D Medical Animation dựa trên nội dung.
    - Chia thành các đoạn 8 giây.
    - Bắt đầu ID từ: ${startId}.
    
    Trả về JSON Array.
    `;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: audioFile.type,
              data: data
            }
          },
          {
            text: promptText
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              time_start: { type: Type.STRING },
              time_end: { type: Type.STRING },
              transcript: { type: Type.STRING },
              transcript_vi: { type: Type.STRING },
              visual_description_vi: { type: Type.STRING },
              veo_prompt: { type: Type.STRING },
            },
            required: ["id", "time_start", "time_end", "transcript", "transcript_vi", "visual_description_vi", "veo_prompt"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    try {
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const segments: VeoSegment[] = JSON.parse(cleanText);
      return segments;
    } catch (e) {
      console.error("Failed to parse JSON", text);
      throw new Error("Invalid JSON response from AI");
    }

  } catch (error) {
    console.error("Error analyzing audio chunk:", error);
    throw error;
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};