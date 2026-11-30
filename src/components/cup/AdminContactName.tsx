import { messageLink } from "@/lib/messageLink";

export default function AdminContactName({ name, phone }: { name: string; phone?: string | null }) {
  const href = messageLink(phone);
  if (!href) return <span title="No usable phone number saved">{name}</span>;
  return (
    <a
      href={href}
      aria-label={`Text ${name}`}
      title={`Text ${name}`}
      className="text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {name}
    </a>
  );
}