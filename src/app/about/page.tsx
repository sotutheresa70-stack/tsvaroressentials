import { PlaceHolderImages } from '@/lib/placeholder-images';
import Image from 'next/image';

export default function AboutPage() {
  const aboutImage = PlaceHolderImages.find((img) => img.id === 'hero-1');

  return (
    <div className="container mx-auto py-12 md:py-24">
      <div className="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-headline font-bold mb-6">
            About TS Varor Essentials
          </h1>
          <div className="space-y-4 text-lg text-muted-foreground">
            <p>
              Founded on the principles of purity and sustainability, TS Varor
              Essentials is more than just a brand; it's a lifestyle. We believe
              that what you put on your body and in your home should be as
              wholesome and natural as the world around us.
            </p>
            <p>
              Our journey began with a simple mission: to create high-quality,
              ethically-sourced products that promote well-being and a
              harmonious connection with nature. From our soothing skincare to
              our eco-friendly home goods, every item in our collection is
              thoughtfully curated and crafted with care.
            </p>
            <p>
              We are committed to transparency, quality, and the well-being of
              our customers and our planet. Join us in embracing a life of
              natural balance and tranquility.
            </p>
          </div>
        </div>
        <div className="relative h-80 md:h-[500px] w-full">
            {aboutImage && (
                 <Image
                    src={aboutImage.imageUrl}
                    alt={aboutImage.description}
                    fill
                    className="object-cover rounded-lg shadow-lg"
                    data-ai-hint={aboutImage.imageHint}
                />
            )}
        </div>
      </div>
    </div>
  );
}
