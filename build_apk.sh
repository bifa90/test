#!/bin/bash
echo "جاري تجميع ملفات اللعبة لتحويلها إلى APK..."
zip -r adventure_isle_mobile.zip adventure-isle/ -x "*.git*"
echo "تم إنشاء الملف: adventure_isle_mobile.zip"
echo "يمكنك الآن تحميل هذا الملف ورفعه لموقع مثل (Website 2 APK Builder) أو (GoNative)."
