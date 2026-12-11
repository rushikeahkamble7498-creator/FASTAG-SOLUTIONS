import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs/promises';
import firebaseConfig from '@/firebase-applet-config.json';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string; emailVerified: boolean } | null> {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    if (!segments || segments.length < 2) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    const [bucket, ...rest] = segments;

    // Public website media banners/videos
    if (bucket === 'media' && rest.length === 1) {
      const fileName = rest[0];
      if (!/^[a-zA-Z0-9_.\-]+$/.test(fileName)) {
        return NextResponse.json({ error: 'Invalid filename.' }, { status: 400 });
      }
      const mediaDir = path.resolve(UPLOADS_ROOT, 'media');
      const targetPath = path.resolve(mediaDir, fileName);
      if (!targetPath.startsWith(mediaDir + path.sep)) {
        return NextResponse.json({ error: 'Invalid path.' }, { status: 400 });
      }
      const fileBytes = await fs.readFile(targetPath);
      const ext = path.extname(fileName).toLowerCase();
      return new NextResponse(fileBytes, {
        status: 200,
        headers: {
          'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // Protected citizen documents
    if (bucket === 'documents' && rest.length === 2) {
      const [ownerUid, fileName] = rest;
      if (!/^[a-zA-Z0-9_\-]+$/.test(ownerUid) || !/^[a-zA-Z0-9_.\-]+$/.test(fileName)) {
        return NextResponse.json({ error: 'Invalid document reference.' }, { status: 400 });
      }

      const authHeader = req.headers.get('authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
      }
      const idToken = authHeader.slice(7).trim();
      const authUser = await verifyFirebaseIdToken(idToken);
      if (!authUser) {
        return NextResponse.json({ error: 'Invalid or expired session.' }, { status: 401 });
      }

      const isOwner = authUser.uid === ownerUid;
      if (!isOwner) {
        const isBootstrappedCeo =
          authUser.email.toLowerCase() === 'rushikeahkamble7498@gmail.com' &&
          authUser.emailVerified;
        const role = isBootstrappedCeo ? 'ceo' : await fetchUserRole(idToken, authUser.uid);
        if (!role || !['staff', 'admin', 'ceo'].includes(role)) {
          return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
        }
      }

      const docsDir = path.resolve(UPLOADS_ROOT, 'documents', ownerUid);
      const targetPath = path.resolve(docsDir, fileName);
      if (!targetPath.startsWith(docsDir + path.sep)) {
        return NextResponse.json({ error: 'Invalid path.' }, { status: 400 });
      }
      const fileBytes = await fs.readFile(targetPath);
      const ext = path.extname(fileName).toLowerCase();
      return new NextResponse(fileBytes, {
        status: 200,
        headers: {
          'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        },
      });
    }

    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
}
