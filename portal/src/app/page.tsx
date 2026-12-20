import Link from "next/link";
import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { currentUser } from "@/server/session";
import { splashServices } from "@/server/services";
import { ServiceIcon } from "@/components/service-icon";

export const dynamic = "force-dynamic";

export default async function SplashPage() {
  if (await currentUser()) redirect("/portal");
  const services = await splashServices();
  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="wrap">
          <h1 id="hero-heading">{config.coopName}</h1>
          <p>Community services that you own with your neighbors: shared tools, mail drop-off, repair nights and more.</p>
          <div className="actions">
            <Link className="button gold" href="/sign-in">
              Member sign in
            </Link>
            <Link className="button ghost" href="/join">
              Ask to join
            </Link>
          </div>
        </div>
      </section>
      <main id="main" className="wrap">
        <section className="splash-section" aria-labelledby="how-heading">
          <h2 id="how-heading">How it works</h2>
          <p className="lede">
            Neighbors share ownership, make decisions together, and run the services the community needs. One membership
            and one sign-in open every co-op service.
          </p>
          <div className="pillars">
            <article>
              <h3>Community owned</h3>
              <p>Services and shared equipment are owned and run by members, in reclaimed neighborhood storefronts.</p>
            </article>
            <article>
              <h3>Decided together</h3>
              <p>Members have a say in budgets, membership and which services the co-op offers next.</p>
            </article>
            <article>
              <h3>Open to the neighborhood</h3>
              <p>Many ways to take part, from sweat equity to paid tiers, with benefits beyond members.</p>
            </article>
          </div>
        </section>
        {services.length > 0 && (
          <section className="splash-section" aria-labelledby="services-heading">
            <h2 id="services-heading">Co-op services</h2>
            <p className="lede">Members sign in once to use any of these.</p>
            <ul className="tiles">
              {services.map((s) => (
                <li key={s.id}>
                  <div className={`tile${s.status === "live" ? "" : " inactive"}`}>
                    <ServiceIcon icon={s.icon} name={s.name} />
                    <h3>{s.name}</h3>
                    {s.description && <p>{s.description}</p>}
                    {s.status === "coming_soon" && <span className="badge gold">Coming soon</span>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <footer className="site-footer">
        <div className="wrap">{config.coopName} · A community-owned cooperative</div>
      </footer>
    </>
  );
}
