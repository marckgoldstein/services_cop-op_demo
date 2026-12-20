import type { Metadata } from "next";
import { requireAdmin } from "@/server/session";
import { listMembers, listPendingRequests } from "@/server/members";
import { AddMemberForm } from "./add-member-form";
import { decideRequestAction, updateMemberAction } from "./actions";

export const metadata: Metadata = { title: "Members" };

const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/New_York" });

export default async function AdminMembersPage() {
  const me = await requireAdmin();
  const [members, requests] = await Promise.all([listMembers(), listPendingRequests()]);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Members</h1>
          <p>Everyone who can sign in to the portal and the co-op&apos;s services.</p>
        </div>
      </div>

      <section className="section" aria-labelledby="requests-heading" style={{ marginTop: 0 }}>
        <h2 id="requests-heading">Requests to join ({requests.length})</h2>
        {requests.length === 0 ? (
          <p className="hint">No requests waiting.</p>
        ) : (
          <div className="table-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Note</th>
                  <th scope="col">Asked</th>
                  <th scope="col">
                    <span className="sr-only">Decision</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td>{r.note || "—"}</td>
                    <td>{dateFmt.format(r.createdAt)}</td>
                    <td>
                      <form action={decideRequestAction} className="actions">
                        <input type="hidden" name="requestId" value={r.id} />
                        <button className="button small" name="decision" value="approve" aria-label={`Approve ${r.name}`}>
                          Approve
                        </button>
                        <button className="button secondary small" name="decision" value="decline" aria-label={`Decline ${r.name}`}>
                          Decline
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="two-col section">
        <section aria-labelledby="members-heading">
          <h2 id="members-heading">All members ({members.length})</h2>
          <div className="table-wrap">
            <table className="stack-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">
                    <span className="sr-only">Changes</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.name}
                      <br />
                      <span className="hint">{m.email}</span>
                    </td>
                    <td>
                      {m.role === "admin" ? "Admin" : "Member"}
                      {m.banned && (
                        <>
                          {" "}
                          <span className="badge red">Suspended</span>
                        </>
                      )}
                    </td>
                    <td>
                      {m.id === me.id ? (
                        <span className="hint">You</span>
                      ) : (
                        <form action={updateMemberAction} className="actions">
                          <input type="hidden" name="userId" value={m.id} />
                          {m.role === "admin" ? (
                            <button className="button secondary small" name="change" value="make-member" aria-label={`Remove admin role from ${m.name}`}>
                              Remove admin
                            </button>
                          ) : (
                            <button className="button secondary small" name="change" value="make-admin" aria-label={`Make ${m.name} an admin`}>
                              Make admin
                            </button>
                          )}
                          {m.banned ? (
                            <button className="button secondary small" name="change" value="restore" aria-label={`Restore ${m.name}`}>
                              Restore
                            </button>
                          ) : (
                            <button className="button danger small" name="change" value="suspend" aria-label={`Suspend ${m.name}`}>
                              Suspend
                            </button>
                          )}
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <AddMemberForm />
      </div>
    </>
  );
}
