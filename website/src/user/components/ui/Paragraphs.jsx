// Admin-written text -> paragraphs. A blank line starts a new paragraph,
// a single line break stays a line break. Plain text only (no HTML).
export default function Paragraphs({ text = '', className, paragraphClassName }) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={className}>
      {paragraphs.map((p, i) => (
        <p key={i} className={paragraphClassName}>
          {p.split('\n').map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
