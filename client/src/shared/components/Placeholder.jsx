// Temporary block used by pages until the real UI is built (works on dark and light backgrounds)
export default function Placeholder({ title, description }) {
  return (
    <section className="rounded-xl border-2 border-dashed border-current/25 p-6 sm:p-10">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 text-sm opacity-70 sm:text-base">{description}</p>}
    </section>
  );
}
