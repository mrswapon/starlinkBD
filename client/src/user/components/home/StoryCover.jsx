import Image from 'next/image';

// Story background: uploaded image if present, otherwise its gradient
export default function StoryCover({ story, sizes }) {
  if (story.image) {
    return <Image src={story.image} alt="" fill sizes={sizes} className="object-cover" />;
  }
  return <div aria-hidden="true" className="absolute inset-0" style={{ background: story.bg }} />;
}
