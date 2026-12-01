// Temporary block used by every page until the real UI is built
export default function Placeholder({ title, description }) {
  return (
    <section className="rounded-xl border-2 border-dashed border-gray-300 p-6 sm:p-10">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 text-sm text-gray-500 sm:text-base">{description}</p>}
    </section>
  );
}
