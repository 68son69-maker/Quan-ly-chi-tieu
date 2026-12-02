# Quan Ly Chi Tieu

SUA GI -> SUA FILE NAO (moi viec chi dung 1 cho):

| Viec                                        | File               |
|---------------------------------------------|--------------------|
| Mau sac, font, hieu ung, kich thuoc         | css/style.css      |
| So tien / hu / danh muc mac dinh            | js/data.js         |
| Sua loi, sua cach tinh, nut co san          | js/app.js          |
| THEM CHUC NANG MOI (co giao dien + logic)   | js/features.js     |
| Chu / bo cuc khung trang (hiem khi)         | index.html         |

Them chuc nang moi: chi viet them 1 khoi addFeature({...}) o cuoi js/features.js.
Khoi do tu chua giao dien + CSS rieng + logic, khong phai sua file nao khac.
(Huong dan chi tiet nam o dau file js/features.js)

Ha tang, hau nhu khong phai dong vao: sw.js (offline), manifest.json, icon-192.png, icon-512.png

Luu y: du lieu mac dinh trong js/data.js chi co tac dung khi may chua co du lieu hoac bam "Xoa het".

## Quy trinh sua nhanh
1. Dan code (do tro ly gui) vao cuoi file Dan-Code-Vao-Day.txt, bam Ctrl+S
2. Bam Ctrl+Shift+B  (hoac Terminal:  .\sua)
3. Xem thu bang Live Server (Go Live)
4. On thi: Ctrl+Shift+P -> Tasks: Run Task -> "3. Day len GitHub"
Sua nham? Terminal:  git restore .   (ve ban da commit gan nhat)
(Cung co the sua thang vao dung 1 file theo bang tren trong VS Code, khong can qua file nay.)

Luu y: ten file tren GitHub phai la chu thuong: index.html, css/style.css, js/*.js, sw.js. Kiem tra:  git ls-files
