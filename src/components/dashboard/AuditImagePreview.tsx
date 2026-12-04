"use client";

import { useState } from "react";

export interface AuditImage {
  url: string;
  name: string;
}

export default function AuditImagePreview({ image, label, compact = false }: { image?: AuditImage; label: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="space-y-1.5">
      {!compact && <figcaption className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</figcaption>}
      {image ? (
        <a href={image.url} target="_blank" rel="noreferrer" className="kj-focus-ring inline-block rounded-md text-blue-700 hover:underline dark:text-blue-300">
          {failed || /\.pdf$/i.test(image.name) ? "Open attachment" : (
            // The file endpoint requires the signed-in browser's session.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.url} alt={label} width={128} height={104} loading="lazy" onError={() => setFailed(true)}
              className={`rounded-md border border-slate-200 bg-white object-contain dark:border-slate-700 ${compact ? "h-11 w-12" : "h-26 w-32"}`} />
          )}
        </a>
      ) : <p className="text-xs text-slate-500 dark:text-slate-400">{compact ? "?" : "No image uploaded"}</p>}
    </figure>
  );
}

