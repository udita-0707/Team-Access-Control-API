import { describe, expect, it } from "@jest/globals";
import {
  api,
  authHeader,
  createOrg,
  signup,
  uniqueEmail,
} from "../helpers/api.js";
import { addMembership } from "../helpers/db.js";

type RoleName = "owner" | "admin" | "member" | "viewer";

const USERS_READ_MATRIX: Record<RoleName | "non-member", number> = {
  owner: 200,
  admin: 200,
  member: 200,
  viewer: 200,
  "non-member": 403,
};

const PROJECTS_WRITE_MATRIX: Record<RoleName | "non-member", number> = {
  owner: 200,
  admin: 200,
  member: 200,
  viewer: 403,
  "non-member": 403,
};

describe("RBAC permission guards", () => {
  async function setupOrgWithRoles() {
    const owner = await signup(uniqueEmail("rbac-owner"));
    const { org } = await createOrg(owner.accessToken, "RBAC Org");

    const roles: Record<RoleName, { email: string; accessToken: string; userId: string }> =
      {} as never;

    for (const roleName of ["admin", "member", "viewer"] as const) {
      const user = await signup(uniqueEmail(`rbac-${roleName}`));
      await addMembership(user.user.id, org.id, roleName);
      roles[roleName] = {
        email: user.user.email,
        accessToken: user.accessToken,
        userId: user.user.id,
      };
    }

    const outsider = await signup(uniqueEmail("rbac-outsider"));

    return {
      orgId: org.id,
      actors: {
        owner: {
          accessToken: owner.accessToken,
          userId: owner.user.id,
        },
        admin: roles.admin,
        member: roles.member,
        viewer: roles.viewer,
        "non-member": {
          accessToken: outsider.accessToken,
          userId: outsider.user.id,
        },
      },
    };
  }

  it("enforces users.read on GET /memberships", async () => {
    const { orgId, actors } = await setupOrgWithRoles();

    for (const [role, expectedStatus] of Object.entries(USERS_READ_MATRIX)) {
      const actor = actors[role as keyof typeof actors];
      const res = await api()
        .get(`/orgs/${orgId}/memberships`)
        .set(authHeader(actor.accessToken));

      expect(res.status).toBe(expectedStatus);
    }
  });

  it("enforces projects.write on GET /test-permission", async () => {
    const { orgId, actors } = await setupOrgWithRoles();

    for (const [role, expectedStatus] of Object.entries(
      PROJECTS_WRITE_MATRIX
    )) {
      const actor = actors[role as keyof typeof actors];
      const res = await api()
        .get(`/orgs/${orgId}/test-permission`)
        .set(authHeader(actor.accessToken));

      expect(res.status).toBe(expectedStatus);
    }
  });
});
