# حسابي ماركت — تشغيل وبناء التطبيق على Android و Windows

## 1) أسهل طريقة لبناء ملف `.apk` مجاناً (بدون تثبيت Android Studio!) — GitHub Actions
يحتوي هذا المشروع على ملف جاهز: `.github/workflows/build-apk.yml`

1. اعمل Repository جديد (Public) على https://github.com/new باسم `hisabi-market`.
2. ارفع **كل محتويات مجلد `Hisabi-Market`** (بما فيها مجلد **`.github`**).
   > إذا لم يظهر مجلد `.github` عند السحب بالمتصفح، اضغط **Add file → Create new file** واكتب المسار:
   > `.github/workflows/build-apk.yml`
   > ثم انسخ محتوى الملف بداخله واضغط **Commit changes**.
3. افتح تبويب **Actions** داخل المستودع على GitHub.
4. انتظر ~3 دقائق حتى تظهر علامة ✅ خضراء على **Build Android APK (Hisabi Market)**.
5. اضغط عليها، وانزل تحت قسم **Artifacts**، وحمّل **`Hisabi-Market-APK`**.
6. فك الضغط على موبايلك الأندرويد وثبّت ملف **`Hisabi-Market.apk`** مباشرة!

---

## 2) تشغيله كبرنامج ديسك توب على Windows (بدون أي تثبيت)
اضغط مرتين على **`launch-desktop.bat`** (أو اختصار **`Hisabi Market`** على سطح المكتب).

### بناء `.exe` محلياً عبر Electron (اختياري)
بعد تثبيت **Node.js (LTS)**:
```powershell
npm install
npm run build:win
```

---

## 3) بناء `.apk` محلياً عبر Capacitor + Android Studio (اختياري)
بعد تثبيت **Node.js (LTS)** و **Android Studio**:
```powershell
npm install
npm run android:add
npm run android:open
```

> **ملاحظة:** بيانات المبيعات والمخزون تُحفظ محلياً في `localStorage` داخل كل جهاز على حدة. استخدم زر **تصدير CSV / Excel** لأخذ نسخة احتياطية يومياً.
