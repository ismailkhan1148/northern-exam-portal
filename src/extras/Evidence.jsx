import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, ChevronLeft, ChevronRight } from 'lucide-react';

export const MAX_EVIDENCE_IMAGES = 4;
export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024; // 5 MB per photo
const SHRINK_ABOVE_BYTES = 1024 * 1024; // photos bigger than 1 MB are scaled down
const MAX_SIDE = 1600;

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsDataURL(file);
  });

// Phone photos are large; scale them down so the page stays light. Falls back to the original on any problem.
const shrink = (dataUrl) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(dataUrl), 4000);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const g = canvas.getContext('2d');
        if (!g) throw new Error('no canvas');
        g.drawImage(img, 0, 0, canvas.width, canvas.height);
        clearTimeout(timer);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        clearTimeout(timer);
        resolve(dataUrl);
      }
    };
    img.onerror = () => { clearTimeout(timer); resolve(dataUrl); };
    img.src = dataUrl;
  });

let counter = 0;

/** Upload box used in the HOD's cheating report form. Optional. */
export function EvidenceUploader({ value, onChange, onError }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const left = MAX_EVIDENCE_IMAGES - value.length;

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (images.length < files.length) onError?.('Only image files can be attached (JPG, PNG, WEBP).');
    const tooBig = images.filter((f) => f.size > MAX_EVIDENCE_BYTES);
    if (tooBig.length) onError?.(`${tooBig.length === 1 ? tooBig[0].name : `${tooBig.length} photos`} larger than 5 MB, so not added.`);
    let accepted = images.filter((f) => f.size <= MAX_EVIDENCE_BYTES);
    if (accepted.length > left) {
      onError?.(`You can attach up to ${MAX_EVIDENCE_IMAGES} photos. Extra photos were not added.`);
      accepted = accepted.slice(0, left);
    }
    if (accepted.length === 0) return;
    setBusy(true);
    try {
      const added = [];
      for (const file of accepted) {
        const raw = await readAsDataUrl(file);
        const dataUrl = file.size > SHRINK_ABOVE_BYTES ? await shrink(raw) : raw;
        counter += 1;
        added.push({ id: `ev-${Date.now()}-${counter}`, name: file.name, dataUrl });
      }
      onChange([...value, ...added]);
    } catch {
      onError?.('A photo could not be read. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        Photo Evidence <span className="font-normal text-slate-500">(optional, if the invigilator has photos)</span>
      </label>
      <input ref={inputRef} type="file" accept="image/*" multiple className="sr-only" onChange={handleFiles} aria-label="Upload photo evidence" tabIndex={-1} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={left <= 0 || busy}
        className="ev-drop"
      >
        <ImagePlus size={18} aria-hidden="true" />
        <span>
          <strong>{busy ? 'Adding photos...' : left <= 0 ? 'Photo limit reached' : 'Upload image'}</strong>
          <small>JPG, PNG or WEBP, up to {MAX_EVIDENCE_IMAGES} photos, 5 MB each</small>
        </span>
      </button>
      {value.length > 0 && (
        <ul className="ev-previews" aria-label="Attached photos">
          {value.map((img) => (
            <li key={img.id}>
              <img src={img.dataUrl} alt={`Attached evidence: ${img.name}`} />
              <button type="button" className="ev-remove" aria-label={`Remove photo ${img.name}`} onClick={() => onChange(value.filter((x) => x.id !== img.id))}>
                <X size={13} aria-hidden="true" />
              </button>
              <span title={img.name}>{img.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Read-only thumbnails with a full-size viewer. Used by the Deputy, Controller and HOD views of a case. */
export function EvidenceGallery({ images }) {
  const [open, setOpen] = useState(-1);
  const list = images || [];

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % list.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + list.length) % list.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, list.length]);

  if (list.length === 0) return null;
  const current = list[open];
  return (
    <div className="ev-gallery">
      <span className="ev-label">Photo evidence ({list.length})</span>
      <ul className="ev-thumbs">
        {list.map((img, i) => (
          <li key={img.id}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`View photo ${i + 1} of ${list.length}: ${img.name}`}>
              <img src={img.dataUrl} alt="" />
            </button>
          </li>
        ))}
      </ul>
      {current && (
        <div className="ev-lightbox" role="dialog" aria-modal="true" aria-label="Photo evidence viewer" onClick={() => setOpen(-1)}>
          <div className="ev-lightbox-body" onClick={(e) => e.stopPropagation()}>
            <img src={current.dataUrl} alt={`Evidence photo ${open + 1} of ${list.length}: ${current.name}`} />
            <div className="ev-lightbox-bar">
              <span>{open + 1} of {list.length} · {current.name}</span>
              <div>
                {list.length > 1 && (
                  <>
                    <button type="button" onClick={() => setOpen((open - 1 + list.length) % list.length)} aria-label="Previous photo"><ChevronLeft size={18} /></button>
                    <button type="button" onClick={() => setOpen((open + 1) % list.length)} aria-label="Next photo"><ChevronRight size={18} /></button>
                  </>
                )}
                <button type="button" onClick={() => setOpen(-1)} aria-label="Close viewer" autoFocus><X size={18} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
