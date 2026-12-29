import Image from 'next/image';

// One story photo (src), or the story's gradient when it has no photos
export default function StoryCover({ story, src = story.cover, sizes, priority }) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={src.startsWith('data:')} // data: URLs can't be optimized; Cloudinary URLs are
        className="object-cover"
      />
    );
  }
  return <div aria-hidden="true" className="absolute inset-0" style={{ background: story.bg }} />;
}
