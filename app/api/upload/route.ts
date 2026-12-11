import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import firebaseConfig from '@/firebase-applet-config.json';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const DOC_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
]);

const EXT_MAP: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedAuthUser | null> {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: String(user.localId),
      email: String(user.email || ''),
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

async function fetchUserRole(idToken: string, uid: string): Promise<string | null> {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/users/${encodeURIComponent(uid)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const docData = await res.json();
    const isActive = docData?.fields?.isActive?.booleanValue;
    const role = docData?.fields?.role?.stringValue;
    if (isActive === false) return null;
    return role || null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const idToken = authHeader.slice(7).trim();
    const authUser = await verifyFirebaseIdToken(idToken);
    if (!authUser) {
      return NextResponse.json({ error: 'Invalid or expired session token.' }, { status: 401 });
    }
    if (!authUser.emailVerified) {
      return NextResponse.json(
        { error: 'Please verify your email address before uploading files.' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const kind = String(formData.get('kind') || 'document');
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    if (!['document', 'media'].includes(kind)) {
      return NextResponse.json({ error: 'Invalid upload kind.' }, { status: 400 });
    }

    if (kind === 'media') {
      const isBootstrappedCeo =
        authUser.email.toLowerCase() === 'rushikeahkamble7498@gmail.com';
      const role = isBootstrappedCeo ? 'ceo' : await fetchUserRole(idToken, authUser.uid);
      if (role !== 'admin' && role !== 'ceo') {
        return NextResponse.json(
          { error: 'Only Admin or CEO accounts can upload website media.' },
          { status: 403 }
        );
      }
      if (!MEDIA_MIMES.has(file.type)) {
        return NextResponse.json(
          { error: 'Unsupported media format. Allowed: JPG, PNG, WEBP, MP4, WEBM.' },
          { status: 400 }
        );
      }
      if (file.size <= 0 || file.size > 25 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Media file must be between 1 byte and 25 MB.' },
          { status: 400 }
        );
      }

      const ext = EXT_MAP[file.type] || 'bin';
      const safeFileName = `banner_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const mediaDir = path.resolve(UPLOADS_ROOT, 'media');
      await fs.mkdir(mediaDir, { recursive: true });
      const targetPath = path.resolve(mediaDir, safeFileName);
      if (!targetPath.startsWith(mediaDir + path.sep)) {
        return NextResponse.json({ error: 'Invalid file path.' }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(targetPath, buffer);

      return NextResponse.json({
        fileUrl: `/api/files/media/${safeFileName}`,
        fileName: file.name.slice(0, 180),
        mimeType: file.type,
        sizeBytes: file.size,
      });
    }

    // Citizen Document Upload
    if (!DOC_MIMES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported document format. Allowed: PDF, JPG, PNG, WEBP.' },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Document must be between 1 byte and 10 MB.' },
        { status: 400 }
      );
    }

    const safeUid = authUser.uid.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeUid) {
      return NextResponse.json({ error: 'Invalid user identifier.' }, { status: 400 });
    }
    const ext = EXT_MAP[file.type] || 'bin';
    const safeFileName = `doc_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const userDocsDir = path.resolve(UPLOADS_ROOT, 'documents', safeUid);
    await fs.mkdir(userDocsDir, { recursive: true });
    const targetPath = path.resolve(userDocsDir, safeFileName);
    if (!targetPath.startsWith(userDocsDir + path.sep)) {
      return NextResponse.json({ error: 'Invalid file path.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, buffer);

    return NextResponse.json({
      fileUrl: `/api/files/documents/${safeUid}/${safeFileName}`,
      fileName: file.name.slice(0, 180),
      mimeType: file.type,
      sizeBytes: file.size,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Failed to store uploaded file.' }, { status: 500 });
  }
}
