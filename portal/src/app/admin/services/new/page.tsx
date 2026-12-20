import type { Metadata } from "next";
import Link from "next/link";
import { SERVICE_ICONS } from "@/server/services";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "Add a service" };

export default function NewServicePage() {
  return (
    <div className="narrow" style={{ width: "min(100%, 40rem)", marginInline: 0 }}>
      <p>
        <Link href="/admin/services">← Services</Link>
      </p>
      <h1>Add a service</h1>
      <p className="hint" style={{ marginBottom: "1.5rem" }}>
        After you add it, you can turn on portal sign-in so members use their co-op sign-in there.
      </p>
      <ServiceForm serviceId={null} icons={SERVICE_ICONS} />
    </div>
  );
}
