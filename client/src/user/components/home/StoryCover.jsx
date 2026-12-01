import Image from 'next/image';

// Story background: uploaded image if present, otherwise its gradient
export default function StoryCover({ story, sizes }) {
  if (story.image) {
    return (
      <Image
        src={story.image}
        alt=""
        fill
        sizes={sizes}
        unoptimized={story.image.startsWith('data:')} // demo uploads (Phase 4: real URLs get optimized)
        className="object-cover"
      />
    );
  }
  return <div aria-hidden="true" className="absolute inset-0" style={{ background: story.bg }} />;
}
