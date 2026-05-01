/**
 * image-upload-service.ts
 *
 * Handles uploading local image URIs to a remote host.
 *
 * MODE A — Mock / local (default, USE_CLOUDINARY = false)
 *   Returns the local file URI unchanged.
 *   Images are stored on-device and visible only on that device.
 *   Use this during development — no account needed.
 *
 * MODE B — Cloudinary (USE_CLOUDINARY = true)
 *   Uploads to Cloudinary via their unsigned upload preset.
 *   Returns a permanent HTTPS URL visible to all users.
 *
 *   Setup (one-time):
 *     1. Create a free Cloudinary account → https://cloudinary.com
 *     2. Dashboard → Settings → Upload → Add upload preset → set to "Unsigned"
 *     3. Add to .env:
 *          CLOUDINARY_CLOUD_NAME=your_cloud_name
 *          CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset
 *     4. app.config.js already reads these via process.env — no extra config needed.
 *
 * Usage:
 *   const url = await uploadImage(localUri);
 *   const urls = await uploadImages(localUris, (done, total) => setProgress(done/total));
 */

import Constants from 'expo-constants';

const extra = (Constants.expoConfig ?? (Constants as any).manifest)?.extra ?? {};

const CLOUD_NAME     = (extra.cloudinaryCloudName    as string) ?? '';
const UPLOAD_PRESET  = (extra.cloudinaryUploadPreset as string) ?? '';
const USE_CLOUDINARY = !!(CLOUD_NAME && UPLOAD_PRESET);

// ─── Single image upload ──────────────────────────────────────────────────────

export async function uploadImage(localUri: string): Promise<string> {
  if (!USE_CLOUDINARY) {
    // Mock mode: return the local URI as-is
    return localUri;
  }

  const formData = new FormData();
  // React Native's FormData accepts { uri, name, type } for file fields
  formData.append('file', {
    uri:  localUri,
    name: `property_${Date.now()}.jpg`,
    type: 'image/jpeg',
  } as any);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'propdeal/properties');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData },
  );

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message ?? `Cloudinary upload failed (${res.status})`);
  }

  const json = await res.json();
  // Return the secure HTTPS URL
  return json.secure_url as string;
}

// ─── Batch upload with progress callback ─────────────────────────────────────

/**
 * Uploads multiple images sequentially.
 * @param uris        Array of local file URIs from expo-image-picker
 * @param onProgress  Called after each image completes: (uploadedCount, totalCount)
 * @returns           Array of public URLs in the same order as input
 */
export async function uploadImages(
  uris: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<string[]> {
  const results: string[] = [];

  for (let i = 0; i < uris.length; i++) {
    const url = await uploadImage(uris[i]);
    results.push(url);
    onProgress?.(i + 1, uris.length);
  }

  return results;
}
