import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logError } from '@/lib/logger';
import { apiLimiter } from '@/lib/rate-limit';
import { uploadImage, deleteImage, isCloudinaryConfigured } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rateLimited = await apiLimiter(request);
  if (rateLimited) return rateLimited;

  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;

    const property = await prisma.property.findUnique({
      where: { id },
      include: { broker: { select: { userId: true } } },
    });

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    const isOwner = property.broker.userId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Only the property owner or admin can upload images' }, { status: 403 });
    }

    const body = await request.json();
    const { images } = body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'No images provided' }, { status: 400 });
    }

    if (images.length > 20) {
      return NextResponse.json({ error: 'Maximum 20 images allowed' }, { status: 400 });
    }

    const currentImages = JSON.parse(property.images || '[]');
    const newImageUrls: string[] = [];

    for (const img of images) {
      if (typeof img !== 'string') {
        return NextResponse.json({ error: 'Invalid image data' }, { status: 400 });
      }

      if (isCloudinaryConfigured() && img.startsWith('data:image')) {
        const result = await uploadImage(img, `properties/${id}`);
        if (result) {
          newImageUrls.push(result.url);
        } else {
          newImageUrls.push(img);
        }
      } else {
        newImageUrls.push(img);
      }
    }

    const allImages = [...currentImages, ...newImageUrls];

    if (allImages.length > 20) {
      return NextResponse.json({ error: 'Maximum 20 images allowed total' }, { status: 400 });
    }

    const updated = await prisma.property.update({
      where: { id },
      data: { images: JSON.stringify(allImages) },
      include: { broker: { include: { user: { select: { id: true, name: true, email: true, role: true } } } } },
    });

    return NextResponse.json({ success: true, data: updated });

  } catch (error) {
    logError('Failed to update property images', { error: String(error) });
    return NextResponse.json({ error: 'Failed to update property images' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rateLimited = await apiLimiter(request);
  if (rateLimited) return rateLimited;

  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;

    const property = await prisma.property.findUnique({
      where: { id },
      include: { broker: { select: { userId: true } } },
    });

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    const isOwner = property.broker.userId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Only the property owner or admin can delete images' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const index = parseInt(searchParams.get('index') || '-1');

    if (index < 0) {
      return NextResponse.json({ error: 'Invalid image index' }, { status: 400 });
    }

    const currentImages = JSON.parse(property.images || '[]');
    if (index >= currentImages.length) {
      return NextResponse.json({ error: 'Image index out of range' }, { status: 400 });
    }

    const removedImage = currentImages[index];

    if (isCloudinaryConfigured() && removedImage.includes('cloudinary.com')) {
      const urlParts = removedImage.split('/');
      const uploadIndex = urlParts.indexOf('upload');
      if (uploadIndex !== -1) {
        const publicIdParts = urlParts.slice(uploadIndex + 2);
        const publicId = publicIdParts.join('/').replace(/\.[^.]+$/, '');
        await deleteImage(publicId);
      }
    }

    currentImages.splice(index, 1);

    const updated = await prisma.property.update({
      where: { id },
      data: { images: JSON.stringify(currentImages) },
    });

    return NextResponse.json({ success: true, data: updated });

  } catch (error) {
    logError('Failed to delete property image', { error: String(error) });
    return NextResponse.json({ error: 'Failed to delete property image' }, { status: 500 });
  }
}

// Set or clear the map pin used by the 3D flyover. Owner or admin only.
// Body: { latitude: number, longitude: number } or { latitude: null, longitude: null }
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rateLimited = await apiLimiter(request);
  if (rateLimited) return rateLimited;

  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;

    const property = await prisma.property.findUnique({
      where: { id },
      include: { broker: { select: { userId: true } } },
    });
    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }
    if (property.broker.userId !== userId && userRole !== 'ADMIN') {
      return NextResponse.json({ error: 'Only the property owner or admin can set the map pin' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const lat = body?.latitude;
    const lng = body?.longitude;
    const clearing = lat === null && lng === null;
    const valid =
      typeof lat === 'number' && typeof lng === 'number' &&
      Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    if (!clearing && !valid) {
      return NextResponse.json({ error: 'Enter a valid latitude and longitude' }, { status: 400 });
    }

    const updated = await prisma.property.update({
      where: { id },
      data: { latitude: clearing ? null : lat, longitude: clearing ? null : lng },
      select: { id: true, latitude: true, longitude: true },
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    logError('Failed to update property location', { error: String(error) });
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 });
  }
}
