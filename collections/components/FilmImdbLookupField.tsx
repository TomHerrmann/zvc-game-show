'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TextInput, useField } from '@payloadcms/ui';
import type { TextFieldClientComponent } from 'payload';

type Preview = { poster: string | null; title: string; year: string };

/**
 * IMDb id field for a film row. On blur it looks the film up and fills the
 * row's title and year when they are blank, with a small poster preview. The
 * OMDb poster URL itself is saved server-side by the collection hook.
 */
export const FilmImdbLookupField: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue, showError } = useField<string>({ path });
  const titleField = useField<string>({ path: path.replace(/imdbId$/, 'title') });
  const yearField = useField<string>({ path: path.replace(/imdbId$/, 'year') });

  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const fillRef = useRef({ titleField, yearField });
  fillRef.current = { titleField, yearField };
  const lastLookedUp = useRef('');

  const [status, setStatus] = useState<'idle' | 'loading' | 'found' | 'notfound' | 'error'>('idle');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const onBlur = async () => {
      const id = (valueRef.current || '').trim();
      if (!id || id === lastLookedUp.current || !/^tt\d{7,8}$/.test(id)) return;
      lastLookedUp.current = id;
      setStatus('loading');
      try {
        const res = await fetch(`/api/omdb-lookup?imdbId=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok || !data.found) {
          setStatus('notfound');
          setReason(typeof data.error === 'string' ? data.error : '');
          setPreview(null);
          return;
        }
        const { titleField: t, yearField: y } = fillRef.current;
        if (data.title && !t.value) t.setValue(data.title);
        if (data.year && !y.value) y.setValue(data.year);
        setPreview({ poster: data.poster, title: data.title, year: data.year });
        setStatus('found');
      } catch {
        setStatus('error');
      }
    };
    el.addEventListener('blur', onBlur);
    return () => el.removeEventListener('blur', onBlur);
  }, []);

  return (
    <div>
      <TextInput
        path={path}
        label={field?.label}
        showError={showError}
        value={value || ''}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
        inputRef={inputRef as React.RefObject<HTMLInputElement>}
        placeholder="tt1401143"
        description={field?.admin?.description}
      />
      {status === 'loading' && <p style={{ margin: '0.25rem 0 0', opacity: 0.7 }}>Looking up film…</p>}
      {status === 'notfound' && (
        <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-error-500)' }}>{reason || 'No IMDb match for that ID.'}</p>
      )}
      {status === 'error' && (
        <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-error-500)' }}>Lookup failed. Try again.</p>
      )}
      {status === 'found' && preview && (
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', alignItems: 'center' }}>
          {preview.poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.poster} alt={`${preview.title} poster`} style={{ width: 48, height: 'auto' }} />
          )}
          <strong style={{ fontSize: 13 }}>
            {preview.title}
            {preview.year ? ` (${preview.year})` : ''}
          </strong>
        </div>
      )}
    </div>
  );
};
