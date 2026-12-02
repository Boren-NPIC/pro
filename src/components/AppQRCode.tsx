import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface AppQRCodeProps {
  url: string;
  size?: number;
}

export const AppQRCode: React.FC<AppQRCodeProps> = ({ url, size = 136 }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0B1220',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((generated) => {
        if (active) setDataUrl(generated);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-xl border border-slate-200 bg-white text-[11px] text-slate-400 dark:border-slate-700"
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="QR Code សម្រាប់ដំឡើងកម្មវិធីលើទូរសព្ទ"
      width={size}
      height={size}
      className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-700"
    />
  );
};
