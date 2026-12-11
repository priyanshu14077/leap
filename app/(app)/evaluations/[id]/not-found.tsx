import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-3 px-6 py-24">
      <h1 className="text-[17px] font-semibold text-ink">That evaluation isn&rsquo;t here.</h1>
      <p className="text-body text-ink-muted">It may have been deleted, or it belongs to someone else.</p>
      <Link href="/evaluations" className="text-ui font-medium text-accent-strong">
        Back to evaluations
      </Link>
    </div>
  );
}
