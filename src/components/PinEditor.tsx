'use client';

import { FormEvent, useState } from 'react';

interface Props {
  propertyId: string;
  latitude?: number | null;
  longitude?: number | null;
  onSaved: (lat: number | null, lng: number | null) => void;
}

/** Owner/admin control to set the map pin that powers the 3D view. */
export function PinEditor({ propertyId, latitude, longitude, onSaved }: Props) {
  const [lat, setLat] = useState(latitude != null ? String(latitude) : '');
  const [lng, setLng] = useState(longitude != null ? String(longitude) : '');
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Accept "14.5547, 121.0500" pasted from Google Maps into either box.
  function handlePaste(value: string, set: (v: string) => void) {
    const m = value.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (m) {
      setLat(m[1]);
      setLng(m[2]);
    } else {
      set(value);
    }
  }

  async function save(body: { latitude: number | null; longitude: number | null }) {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/properties/${propertyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save');
      onSaved(body.latitude, body.longitude);
      setMsg(body.latitude == null ? 'Pin removed.' : 'Pin saved.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const la = Number(lat);
    const lo = Number(lng);
    if (!lat || !lng || !Number.isFinite(la) || !Number.isFinite(lo)) {
      setMsg('Enter both numbers, for example 14.5547 and 121.0500.');
      return;
    }
    save({ latitude: la, longitude: lo });
  }

  return (
    <form onSubmit={submit} className="border border-dashed border-secondary-300 p-5 dark:border-secondary-700">
      <p className="text-sm font-medium text-ink dark:text-white">Map pin (only you and admins see this)</p>
      <p className="mt-1 text-xs text-secondary-600 dark:text-secondary-400">
        In Google Maps, right-click the property and click the coordinates to copy them, then paste here.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="block text-xs text-secondary-600 dark:text-secondary-400">
          Latitude
          <input inputMode="decimal" value={lat} onChange={(e) => handlePaste(e.target.value, setLat)} className="input-field mt-1" placeholder="14.5547" />
        </label>
        <label className="block text-xs text-secondary-600 dark:text-secondary-400">
          Longitude
          <input inputMode="decimal" value={lng} onChange={(e) => handlePaste(e.target.value, setLng)} className="input-field mt-1" placeholder="121.0500" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" disabled={saving} className="btn-primary min-h-[44px] py-2">{saving ? 'Saving' : 'Save pin'}</button>
          {latitude != null && (
            <button type="button" disabled={saving} onClick={() => save({ latitude: null, longitude: null })} className="min-h-[44px] px-2 text-sm text-red-700 underline underline-offset-4 dark:text-red-400">
              Remove
            </button>
          )}
        </div>
      </div>
      {msg && <p className="mt-2 text-sm text-secondary-700 dark:text-secondary-300" role="status">{msg}</p>}
    </form>
  );
}
