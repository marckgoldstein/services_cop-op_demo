import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/server/session";
import { canOpenService, isAdmin } from "@/server/access";
import { servicesFor, type Service } from "@/server/services";
import { ServiceIcon } from "@/components/service-icon";

export const metadata: Metadata = { title: "Your services" };

const STATUS_BADGE: Record<Service["status"], { label: string; tone: string } | null> = {
  live: null,
  coming_soon: { label: "Coming soon", tone: "gold" },
  paused: { label: "Paused", tone: "grey" },
  draft: { label: "Draft", tone: "grey" },
};

export default async function PortalPage({ searchParams }: PageProps<"/portal">) {
  const user = await requireMember();
  const { unavailable } = await searchParams;
  const services = await servicesFor(user.role);
  const blocked = typeof unavailable === "string" ? services.find((s) => s.slug === unavailable) : undefined;
  const admin = isAdmin(user.role);

  return (
    <main id="main" className="wrap">
      <div className="page-head">
        <div>
          <h1>Hi, {user.name.split(" ")[0]}</h1>
          <p>Your co-op services. One sign-in opens all of them.</p>
        </div>
      </div>
      {typeof unavailable === "string" && (
        <div className="notice warn" role="status">
          <p>
            {blocked ? <strong>{blocked.name}</strong> : "That service"} isn&apos;t open to members yet. We&apos;ll list it
            here when it is.
          </p>
        </div>
      )}
      {services.length === 0 ? (
        <div className="card">
          <p>No services are open yet. {admin ? <Link href="/admin/services/new">Add the first one</Link> : "Check back soon."}</p>
        </div>
      ) : (
        <ul className="tiles">
          {services.map((s) => {
            const open = canOpenService(s, user.role);
            const badge = s.audience === "admins" ? { label: "Admins only", tone: "red" } : STATUS_BADGE[s.status];
            const body = (
              <>
                <ServiceIcon icon={s.icon} name={s.name} />
                <h3>{s.name}</h3>
                {s.description && <p>{s.description}</p>}
                {badge && <span className={`badge ${badge.tone}`}>{badge.label}</span>}
              </>
            );
            return (
              <li key={s.id}>
                {open ? (
                  <a className={`tile${s.status === "live" ? "" : " inactive"}`} href={s.url}>
                    {body}
                  </a>
                ) : (
                  <div className="tile inactive">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
