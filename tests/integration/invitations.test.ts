import { describe, expect, it } from "@jest/globals";
import {
  api,
  authHeader,
  createOrg,
  signup,
  uniqueEmail,
} from "../helpers/api.js";
import { getRoleId } from "../helpers/db.js";

describe("Invitations", () => {
  async function setupOwnerWithOrg() {
    const owner = await signup(uniqueEmail("invite-owner"));
    const { org } = await createOrg(owner.accessToken, "Invite Org");
    const memberRoleId = await getRoleId("member");
    return { owner, org, memberRoleId };
  }

  it("rejects duplicate pending invitation for the same email", async () => {
    const { owner, org, memberRoleId } = await setupOwnerWithOrg();
    const inviteeEmail = uniqueEmail("invitee");

    await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId })
      .expect(201);

    const duplicate = await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.message).toBe(
      "A pending invitation for this email already exists"
    );
  });

  it("allows re-invite after previous invitation was accepted", async () => {
    const { owner, org, memberRoleId } = await setupOwnerWithOrg();
    const inviteeEmail = uniqueEmail("reinvite");

    const firstInvite = await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId })
      .expect(201);

    const invitee = await signup(inviteeEmail);

    await api()
      .post("/invitations/accept")
      .set(authHeader(invitee.accessToken))
      .send({ token: firstInvite.body.token })
      .expect(200);

    const secondInvite = await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId });

    expect(secondInvite.status).toBe(201);
  });

  it("rejects accept when invitation email does not match logged-in user", async () => {
    const { owner, org, memberRoleId } = await setupOwnerWithOrg();
    const inviteeEmail = uniqueEmail("mismatch");

    const invite = await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId })
      .expect(201);

    const wrongUser = await signup(uniqueEmail("wrong-user"));

    const res = await api()
      .post("/invitations/accept")
      .set(authHeader(wrongUser.accessToken))
      .send({ token: invite.body.token });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(
      "Invitation email does not match your account"
    );
  });

  it("rejects double-accept with the same token", async () => {
    const { owner, org, memberRoleId } = await setupOwnerWithOrg();
    const inviteeEmail = uniqueEmail("double-accept");

    const invite = await api()
      .post(`/orgs/${org.id}/invitations`)
      .set(authHeader(owner.accessToken))
      .send({ email: inviteeEmail, roleId: memberRoleId })
      .expect(201);

    const invitee = await signup(inviteeEmail);

    await api()
      .post("/invitations/accept")
      .set(authHeader(invitee.accessToken))
      .send({ token: invite.body.token })
      .expect(200);

    const secondAccept = await api()
      .post("/invitations/accept")
      .set(authHeader(invitee.accessToken))
      .send({ token: invite.body.token });

    expect(secondAccept.status).toBe(400);
    expect(secondAccept.body.error.message).toBe("Invalid or expired invitation");
  });
});
