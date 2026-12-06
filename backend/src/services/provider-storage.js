import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ApiError } from '../utils/ApiError.js';

function storage() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new ApiError(503, 'Provider document storage is unavailable');
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export const documentTypes = {
  pdf: { mime: 'application/pdf', signature: Buffer.from('%PDF-') },
  png: { mime: 'image/png', signature: Buffer.from('89504e470d0a1a0a', 'hex') },
  jpg: { mime: 'image/jpeg', signature: Buffer.from('ffd8ff', 'hex') },
};

export async function storeDocument(file) {
  const format = Object.keys(documentTypes).find((key) => {
    const { mime, signature } = documentTypes[key];
    return file?.mimetype === mime && file.buffer.subarray(0, signature.length).equals(signature);
  });
  if (!format) throw ApiError.badRequest('Upload a PDF, PNG or JPEG document');

  const publicId = 'sahulat/provider-documents/' + randomUUID() + '.' + format;
  const client = storage();
  await new Promise((resolve, reject) => {
    client.uploader.upload_stream({
      public_id: publicId,
      resource_type: 'raw',
      type: 'authenticated',
      overwrite: false,
    }, (error) => error ? reject(new ApiError(502, 'Provider document upload failed')) : resolve())
      .end(file.buffer);
  });
  return { publicId, format };
}

export async function removeDocument(document) {
  if (!document?.publicId) return;
  try {
    await storage().uploader.destroy(document.publicId, { resource_type: 'raw', type: 'authenticated' });
  } catch {
    console.error('Could not clean up a private provider document');
  }
}

export async function sendDocument(document, res) {
  const url = storage().utils.private_download_url(document.publicId, undefined, {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!response?.ok || !response.body) throw new ApiError(502, 'Provider document download failed');
  res.set('Cache-Control', 'private, no-store');
  res.attachment('provider-document.' + document.format);
  res.type(documentTypes[document.format].mime);
  await pipeline(Readable.fromWeb(response.body), res);
}
