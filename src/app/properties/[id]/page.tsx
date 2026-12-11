'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ContactButtons } from '@/components/ContactButtons';
import { Flyover3D } from '@/components/Flyover3D';
import { PinEditor } from '@/components/PinEditor';
import { InteriorTour } from '@/components/tour/InteriorTour';

interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  status: string;
  price: number;
  address: string;
  city: string;
  province: string;
  bedrooms?: number;
  bathrooms?: number;
  floorArea?: number;
  lotArea?: number;
  carGarage?: number;
  latitude?: number | null;
  longitude?: number | null;
  features: string;
  images: string;
  broker: {
    id: string;
    userId: string;
    slug: string;
    user: { name: string; email: string; role: string };
    contactInfo?: string;
  };
}

function formatPrice(price: number): string {
  if (price >= 1000000) return `₱${(price / 1000000).toFixed(price % 1000000 === 0 ? 0 : 1)}M`;
  return new Intl.NumberFormat('en-PH', {
    style: 'currency', currency: 'PHP',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(price);
}

function getPlaceholderImage(type: string): string {
  const label = type.replace(/_/g, ' ').replace(/[<>&"']/g, '');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect fill="#F3F0EA" width="800" height="500"/><path d="M340 270 L400 220 L460 270 V320 H340 Z" fill="none" stroke="#A39B90" stroke-width="2"/><text fill="#5E5A52" font-family="Georgia, serif" font-size="28" x="400" y="370" text-anchor="middle">${label}</text><text fill="#776F66" font-family="system-ui" font-size="13" letter-spacing="2" x="400" y="398" text-anchor="middle">PHOTOS COMING SOON</text></svg>`)}`;
}

export default function PropertyPage() {
  const params = useParams();
  const { data: session } = useSession();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userRole = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;
  const isOwner = property?.broker.userId === userId;
  const isAdmin = userRole === 'ADMIN';
  const canEditImages = isOwner || isAdmin;

  useEffect(() => {
    if (params.id) {
      fetch(`/api/properties?limit=100`)
        .then((r) => r.json())
        .then((data) => {
          const props = data.data || [];
          const found = props.find((p: Property) => p.id === params.id);
          setProperty(found || null);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [params.id]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !property) return;

    setUploading(true);
    setUploadError(null);

    try {
      const currentImages = JSON.parse(property.images || '[]');
      const newImages: string[] = [];

      for (const file of Array.from(files)) {
        if (currentImages.length + newImages.length >= 20) {
          setUploadError('Maximum 20 images allowed');
          break;
        }

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          setUploadError('Only JPEG, PNG, and WebP images are allowed');
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          setUploadError('File size must be 5MB or less');
          continue;
        }

        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target?.result as string);
          reader.readAsDataURL(file);
        });
        newImages.push(dataUrl);
      }

      if (newImages.length > 0) {
        const allImages = [...currentImages, ...newImages];
        const res = await fetch(`/api/properties/${property.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ images: allImages }),
        });

        if (!res.ok) {
          const data = await res.json();
          setUploadError(data.error || 'Failed to upload images');
          return;
        }

        const updated = await res.json();
        setProperty((prev) => prev ? { ...prev, images: JSON.stringify(updated.data.images) } : prev);
      }
    } catch {
      setUploadError('Failed to process images');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleRemoveImage(index: number) {
    if (!property) return;

    try {
      const res = await fetch(`/api/properties/${property.id}?index=${index}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        setUploadError('Failed to remove image');
        return;
      }

      const currentImages = JSON.parse(property.images || '[]');
      currentImages.splice(index, 1);
      setProperty((prev) => prev ? { ...prev, images: JSON.stringify(currentImages) } : prev);
      if (selectedImage >= currentImages.length) setSelectedImage(Math.max(0, currentImages.length - 1));
    } catch {
      setUploadError('Failed to remove image');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-secondary-900">
        <p className="text-sm text-secondary-500" role="status">Loading property</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-secondary-900">
        <div className="text-center">
          <h1 className="font-serif text-4xl text-ink dark:text-white mb-4">Property not found</h1>
          <Link href="/properties" className="text-primary-600 hover:text-primary-700">Back to Properties</Link>
        </div>
      </div>
    );
  }

  let imageUrls: string[] = [];
  try { imageUrls = JSON.parse(property.images || '[]'); } catch {}
  if (imageUrls.length === 0) imageUrls = [getPlaceholderImage(property.propertyType)];

  let features: string[] = [];
  try { features = JSON.parse(property.features || '[]'); } catch {}

  let contactInfo: any = {};
  try { contactInfo = JSON.parse(property.broker.contactInfo || '{}'); } catch {}

  const brokerContact = {
    phone: contactInfo.phone || undefined,
    whatsapp: contactInfo.whatsapp,
    email: property.broker.user.email,
  };

  return (
    <main className="min-h-screen bg-secondary-50 dark:bg-secondary-900">
      <div className="bg-white dark:bg-secondary-900">
        <div className="wrap py-4">
          <nav aria-label="Breadcrumb" className="text-sm text-secondary-600 dark:text-secondary-400">
            <Link href="/" className="hover:text-primary-600">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/properties" className="hover:text-primary-600">Properties</Link>
            <span className="mx-2">/</span>
            <span className="text-secondary-900 dark:text-white">{property.title}</span>
          </nav>
        </div>
      </div>

      <div className="wrap pb-16 pt-4">
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-secondary-900">
              <div className="aspect-[16/10] bg-secondary-100 dark:bg-secondary-800">
                <img src={imageUrls[selectedImage]} alt={property.title} className="w-full h-full object-cover" />
              </div>
              {imageUrls.length > 1 && (
                <div className="py-3 flex gap-2 overflow-x-auto">
                  {imageUrls.map((url, i) => (
                    <div key={i} className="relative flex-shrink-0 group">
                      <button
                        onClick={() => setSelectedImage(i)}
                        className={`w-20 h-14 rounded overflow-hidden border-2 transition-colors ${
                          selectedImage === i ? 'border-primary-500' : 'border-transparent hover:border-secondary-300'
                        }`}
                      >
                        <img src={url} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />
                      </button>
                      {canEditImages && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRemoveImage(i); }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {imageUrls.length > 1 && (
                <div className="px-4 pb-3 text-center">
                  <p className="text-sm text-secondary-500 dark:text-secondary-400">{selectedImage + 1} of {imageUrls.length} images</p>
                </div>
              )}

              {canEditImages && (
                <div className="px-4 pb-4 border-t border-secondary-200 dark:border-secondary-700 pt-3">
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageUpload} className="hidden" />
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || imageUrls.length >= 20}
                      className="flex items-center gap-2 px-4 py-2 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded-lg text-sm font-medium hover:bg-primary-200 dark:hover:bg-primary-900/60 transition-colors disabled:opacity-50"
                    >
                      {uploading ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      )}
                      {uploading ? 'Uploading...' : 'Add Images'}
                    </button>
                    <span className="text-xs text-secondary-500">{imageUrls.length}/20 images</span>
                  </div>
                  {uploadError && (
                    <p className="text-xs text-red-500 mt-2">{uploadError}</p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-secondary-200 pt-8 dark:border-secondary-750">
              <div className="flex items-center gap-2 mb-4">
                <span className="kicker">
                  {property.propertyType.replace(/_/g, ' ')}
                </span>
                <span className="border border-secondary-300 px-2.5 py-0.5 text-xs text-secondary-700 dark:border-secondary-700 dark:text-secondary-300">
                  {property.status}
                </span>
              </div>

              <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl dark:text-white mb-4">{property.title}</h1>
              <p className="font-serif text-3xl text-ink dark:text-primary-200 mb-3">{formatPrice(property.price)}</p>
              <p className="text-secondary-600 dark:text-secondary-400 mb-8">{property.address}, {property.city}, {property.province}</p>

              <div className="mb-8 grid grid-cols-2 border-y border-secondary-200 md:grid-cols-4 dark:border-secondary-750">
                {property.bedrooms != null && property.bedrooms > 0 && (
                  <div className="py-5 pr-4">
                    <p className="font-serif text-3xl text-ink dark:text-white">{property.bedrooms}</p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">Bedrooms</p>
                  </div>
                )}
                {property.bathrooms != null && property.bathrooms > 0 && (
                  <div className="py-5 pr-4">
                    <p className="font-serif text-3xl text-ink dark:text-white">{property.bathrooms}</p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">Bathrooms</p>
                  </div>
                )}
                {property.floorArea && (
                  <div className="py-5 pr-4">
                    <p className="font-serif text-3xl text-ink dark:text-white">{property.floorArea.toLocaleString()}</p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">Floor Area (sqm)</p>
                  </div>
                )}
                {property.lotArea && (
                  <div className="py-5 pr-4">
                    <p className="font-serif text-3xl text-ink dark:text-white">{property.lotArea.toLocaleString()}</p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">Lot Area (sqm)</p>
                  </div>
                )}
                {property.carGarage != null && property.carGarage > 0 && (
                  <div className="py-5 pr-4">
                    <p className="font-serif text-3xl text-ink dark:text-white">{property.carGarage}</p>
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">Car Garage</p>
                  </div>
                )}
              </div>

              <h2 className="font-serif text-2xl text-ink dark:text-white mb-3">Description</h2>
              <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-line mb-6">{property.description}</p>

              {features.length > 0 && (
                <>
                  <h2 className="font-serif text-2xl text-ink dark:text-white mb-3">Features</h2>
                  <ul className="grid grid-cols-2 gap-2 mb-6">
                    {features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                        <svg aria-hidden="true" className="w-4 h-4 text-primary-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <section aria-labelledby="tour-heading" className="border-t border-secondary-200 pt-8 mb-10 dark:border-secondary-750">
              <p className="kicker mb-2">3D tour</p>
              <h2 id="tour-heading" className="font-serif text-3xl text-ink dark:text-white mb-4">
                {['LOT_ONLY', 'FARM_LOT', 'LAND'].includes(property.propertyType) || (property.propertyType === 'BEACHFRONT' && !property.floorArea) ? 'Walk the lot' : 'Step inside'}
              </h2>
              <InteriorTour
                id={property.id}
                title={property.title}
                address={property.address}
                city={property.city}
                province={property.province}
                price={property.price}
                propertyType={property.propertyType}
                bedrooms={property.bedrooms}
                bathrooms={property.bathrooms}
                floorArea={property.floorArea}
                lotArea={property.lotArea}
                carGarage={property.carGarage}
                features={features}
              />
            </section>

            {property.latitude != null && property.longitude != null && (
              <section aria-labelledby="flyover-heading" className="border-t border-secondary-200 pt-8 dark:border-secondary-750">
                <h2 id="flyover-heading" className="font-serif text-2xl text-ink dark:text-white mb-1">Look around in 3D</h2>
                <p className="mb-4 text-sm text-secondary-600 dark:text-secondary-400">Drag to explore the neighborhood. The map may not show recent construction.</p>
                <Flyover3D
                  lat={property.latitude}
                  lng={property.longitude}
                  label={property.title}
                  className="aspect-[16/10] w-full"
                />
              </section>
            )}

            {canEditImages && (
              <PinEditor
                propertyId={property.id}
                latitude={property.latitude}
                longitude={property.longitude}
                onSaved={(lat, lng) => setProperty({ ...property, latitude: lat, longitude: lng })}
              />
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24 border border-secondary-200 bg-white p-6 dark:border-secondary-750 dark:bg-secondary-800">
              <h2 className="font-serif text-2xl text-ink dark:text-white mb-4">Talk to the broker</h2>
              <div className="mb-4 pb-4 border-b border-secondary-200 dark:border-secondary-700">
                <Link href={`/profile/${property.broker.slug}`} className="text-lg text-ink underline decoration-primary-400 underline-offset-4 hover:text-primary-700 dark:text-white">
                  {property.broker.user.name}
                </Link>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Listing agent</p>
              </div>

              <ContactButtons
                contactInfo={brokerContact}
                professionalName={property.broker.user.name}
                professionalId={property.broker.id}
              />

              <div className="mt-6 pt-6 border-t border-secondary-200 dark:border-secondary-700">
                <p className="text-sm text-secondary-500 dark:text-secondary-400 text-center">
                  Listed on Skyland Homes
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
