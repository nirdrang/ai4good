import { sqlClient, type Stack } from "./live-stack.ts";

type Sql = ReturnType<typeof sqlClient>;

export async function platformAdmin(stack: Stack, sql: Sql): Promise<string> {
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: stack.serviceRoleKey,
      Authorization: `Bearer ${stack.serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: `${crypto.randomUUID()}@example.com`, email_confirm: true }),
  });
  if (created.status >= 400) throw new Error(`provisioning answered ${created.status}`);
  const id = String(((await created.json()) as { id?: string }).id ?? "");
  await sql`insert into public.accounts (id, account_type) values (${id}::uuid, 'platform_admin')`;
  return id;
}

export async function creditProject(stack: Stack, sql: Sql, project: string, micros: bigint): Promise<void> {
  const admin = await platformAdmin(stack, sql);
  await sql`select public.grant_platform_credit(${admin}::uuid, p.org_id, ${String(micros)}::bigint, 'selftest funds')
    from public.projects p where p.id = ${project}::uuid`;
  await sql`select public.allocate_project_credit(${admin}::uuid, ${project}::uuid, ${String(micros)}::bigint)`;
}
