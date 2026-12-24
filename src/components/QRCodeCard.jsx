import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Smartphone, AlertTriangle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function QRCodeCard({ url, title = 'View in AR on Mobile', subtitle, size = 148 }) {
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#2c3e50',
        light: '#ffffff',
      },
    })
      .then((img) => {
        if (active) setDataUrl(img);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('AR link copied to clipboard', 'info');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy link automatically', 'error');
    }
  };

  const isLocalOrHttp = (() => {
    try {
      const parsed = new URL(url);
      const isLocal =
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname.endsWith('.local');
      return isLocal || parsed.protocol !== 'https:';
    } catch {
      return false;
    }
  })();

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-900/70">
      <div className="rounded-xl bg-white p-2 shadow-sm border border-slate-200">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code for ${title}`}
            width={size}
            height={size}
            className="block rounded-lg"
          />
        ) : (
          <div
            style={{ width: size, height: size }}
            className="flex items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 animate-pulse"
          >
            Generating...
          </div>
        )}
      </div>

      <div className="space-y-1">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
          <Smartphone className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          {title}
        </p>
        {subtitle && (
          <p className="max-w-[240px] text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>

      {isLocalOrHttp && (
        <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-left text-[11px] leading-snug text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            This link uses local HTTP (<code className="font-mono">localhost</code>). Mobile AR and
            camera access require a live <strong>HTTPS</strong> URL (such as your Vercel deployment).
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Copied link' : 'Copy AR link'}
      </button>
    </div>
  );
}
