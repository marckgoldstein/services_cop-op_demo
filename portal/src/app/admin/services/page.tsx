import type { Metadata } from "next";
import Link from "next/link";
import { listServices } from "@/server/services";

export const metadata: Metadata = { title: "Services" };

const STATUS_LABEL = { draft: "Draft", coming_soon: "Coming soon", live: "Live", paused: "Paused" } as const;

export default async function AdminServicesPage() {
  const services = await listServices();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Services</h1>
          <p>Each co-op service, usually its own app on a subdomain. Members see them on their portal.</p>
        </div>
        <Link className="button" href="/admin/services/new">
          Add a service
        </Link>
      </div>
      {services.length === 0 ? (
        <div className="card">
          <p>No services yet. Add the tool library first: it&apos;s ready to connect.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Address</th>
                <th scope="col">Status</th>
                <th scope="col">Portal sign-in</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link href={`/admin/services/${s.id}`}>{s.name}</Link>
                    {s.audience === "admins" && <span className="badge red"> Admins only</span>}
                  </td>
                  <td>{s.url}</td>
                  <td>{STATUS_LABEL[s.status]}</td>
                  <td>{s.oauthClientId ? "On" : "Off"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
