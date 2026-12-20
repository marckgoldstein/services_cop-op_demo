import Image from "next/image";

/** A service's icon, or its first letter when it has none. */
export function ServiceIcon({ icon, name }: { icon: string | null; name: string }) {
  if (icon) return <Image src={`/icons/${icon}`} alt="" width={48} height={48} />;
  return (
    <span className="icon-fallback" aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
