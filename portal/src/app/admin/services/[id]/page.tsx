import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { getService, SERVICE_ICONS, signInClientDetails } from "@/server/services";
import { ServiceForm } from "../service-form";
import { SignInSection } from "./sign-in-section";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditServicePage({ params, searchParams }: PageProps<"/admin/services/[id]">) {
  const { id } = await params;
  const { created } = await searchParams;
  const svc = await getService(id);
  if (!svc) notFound();
  const client = svc.oauthClientId ? await signInClientDetails(svc.oauthClientId) : null;

  return (
    <>
      <p>
        <Link href="/admin/services">← Services</Link>
      </p>
      <div className="page-head">
        <h1>{svc.name}</h1>
      </div>
      {created && (
        <p className="notice" role="status">
          Service added. It&apos;s a {svc.status === "draft" ? "draft, so only admins see it" : svc.status.replace("_", " ")} for now.
        </p>
      )}
      <div className="two-col">
        <ServiceForm
          serviceId={svc.id}
          icons={SERVICE_ICONS}
          initial={{
            name: svc.name,
            slug: svc.slug,
            description: svc.description,
            url: svc.url,
            icon: svc.icon ?? "",
            status: svc.status,
            audience: svc.audience,
            showOnSplash: svc.showOnSplash === 1,
            sortOrder: String(svc.sortOrder),
          }}
        />
        <SignInSection
          serviceId={svc.id}
          serviceUrl={svc.url}
          issuer={config.issuer}
          client={client ? { clientId: client.clientId, redirectUris: client.redirectUris } : null}
        />
      </div>
    </>
  );
}
