# P0: การประเมินเครื่องมือ (จากเอกสารเท่านั้น ยังไม่ได้ดาวน์โหลดหรือทดลองรัน)

วันที่ 2026-12-14 · ความเร็ว ความแม่น และการทำงานบน iPhone ยังไม่ได้วัด

## รู้จำเสียงในเครื่อง
| ตัวเลือก | ข้อมูลที่พบ | สัญญาอนุญาต | ข้อสังเกต | แหล่ง |
|---|---|---|---|---|
| sherpa-onnx + โมเดลจีนขนาดเล็ก | มี WebAssembly และมีโมเดล streaming จีนหลายตัว | สัญญาของโมเดลแต่ละตัวยังไม่ได้ตรวจ | ขนาดไฟล์โมเดลยังไม่ได้ยืนยัน | https://k2-fsa.github.io/sherpa/onnx/ |
| Vosk small (vosk-model-small-cn-0.22) + vosk-browser | โมเดล 42M | Apache 2.0 | แพ็กเกจเว็บเวอร์ชัน 0.0.8 อัปเดตไม่บ่อย; อัตราคำผิดที่ผู้ผลิตรายงาน 17–38% ตามชุดทดสอบ | https://alphacephei.com/vosk/models · https://npmjs.com/package/vosk-browser |

## สร้างเสียงต้นแบบ (รันตอนสร้างไฟล์เท่านั้น)
| ตัวเลือก | สัญญาอนุญาต | ข้อสังเกต | แหล่ง |
|---|---|---|---|
| Kokoro-82M-v1.1-zh | Apache 2.0 | มีเสียงจีนหลายเสียง | https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh |
| MeloTTS-Chinese | ยังไม่ได้ตรวจจากต้นทาง | | https://huggingface.co/myshell-ai/MeloTTS-Chinese |
| Piper zh_CN | ตัวโปรแกรมรุ่นปัจจุบันเป็น GPL-3.0 (ตามบทความบุคคลที่สาม) สิทธิ์ของเสียงขึ้นกับชุดข้อมูลฝึก | ต้องตรวจรายเสียง | https://huggingface.co/rhasspy/piper-voices |

## ลำดับขีด
hanzi-writer (โค้ด MIT) + hanzi-writer-data ซึ่งมาจาก Make Me a Hanzi (ข้อมูลภายใต้ Arphic Public License ต้องแนบข้อความสัญญาอนุญาต)
https://github.com/chanind/hanzi-writer · https://github.com/skishore/makemeahanzi

## เฟรมเวิร์กเว็บ
Svelte + Vite (DEC-045)

## ผลวัดจริง (2026-12-15, เสียงสังเคราะห์ Kokoro 30 ไฟล์)
| เครื่องมือ | ขนาดโมเดล | ถูก | CER | โหลด | RTF | หมายเหตุ |
|---|---|---|---|---|---|---|
| Vosk small-cn-0.22 (เบราว์เซอร์) | 43.9 MB | 30/30 | 0.000 | 563 ms | 0.43 | **เลือก** (DEC-046) |
| sherpa small-ctc-int8 (Node WASM) | 21.3 MB | 29/30 | 0.010 | 510 ms | 0.05 | ไม่มีบิลด์เบราว์เซอร์ที่ยืนยัน |
| sherpa 14M-mobile (Node WASM) | 54.3 MB | 27/30 | 0.052 | 323 ms | 0.03 | ผิดบ่อยที่คำ 谢谢 |

ข้อจำกัด: เสียงสังเคราะห์สะอาด ไม่ใช่เสียงผู้เรียน; RTF ของ sherpa วัดใน Node เทียบกับ Vosk ในเบราว์เซอร์ตรงๆ ไม่ได้

TTS: Kokoro v1.1-zh ใช้ได้ตามผลฟังของเจ้าของงาน (DEC-047); ลำดับขีด: ข้อมูล 12/12 ตัวอักษร fixture ครบ
