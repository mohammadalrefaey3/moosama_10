let currentVersion = 0;

export function resetPreview() {
  currentVersion = 0;
  const badge = document.getElementById('previewVersion');
  const area = document.getElementById('previewArea');
  if (badge) badge.textContent = 'الإصدار: 0';
  if (area) {
    area.innerHTML = '<p>لا توجد لقطة شاشة بعد — ستظهر المعاينة هنا عند بدء الجلسة.</p>';
  }
}

export function updatePreview(version, dataUrl) {
  if (!dataUrl || version <= currentVersion) return;
  currentVersion = version;
  const badge = document.getElementById('previewVersion');
  const area = document.getElementById('previewArea');
  if (badge) badge.textContent = `الإصدار: ${version}`;
  if (area) {
    area.innerHTML = `<img src="${dataUrl}" alt="معاينة جلسة المتصفح الحية" class="preview-img" />`;
  }
}
