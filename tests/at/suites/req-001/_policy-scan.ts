import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

export type TenantPosture = 'tenant-isolated' | 'unreachable-by-client-roles';

export const TENANT_CATALOG: { readonly [table: string]: TenantPosture } = {
  organizations: 'tenant-isolated',
  org_memberships: 'tenant-isolated',
  projects: 'tenant-isolated',
  need_intakes: 'tenant-isolated',
  discovery_turns: 'tenant-isolated',
  discovery_scopes: 'tenant-isolated',
  brief_revisions: 'tenant-isolated',
  discovery_confirmations: 'tenant-isolated',
  discovery_brief_messages: 'tenant-isolated',
  discovery_files: 'tenant-isolated',
  discovery_file_parts: 'tenant-isolated',
  discovery_declines: 'tenant-isolated',
  acknowledgments: 'tenant-isolated',
  volunteer_matches: 'tenant-isolated',
  accounts: 'unreachable-by-client-roles',
  volunteer_profiles: 'unreachable-by-client-roles',
  volunteer_profile_causes: 'unreachable-by-client-roles',
  volunteer_match_events: 'unreachable-by-client-roles',
  volunteer_terms_versions: 'unreachable-by-client-roles',
  audit_events: 'unreachable-by-client-roles',
  org_escalation_contacts: 'unreachable-by-client-roles',
  org_vetting: 'unreachable-by-client-roles',
  discovery_spend: 'unreachable-by-client-roles',
  discovery_publications: 'unreachable-by-client-roles',
  cause_labels: 'unreachable-by-client-roles',
  notification_event_types: 'unreachable-by-client-roles',
  notification_events: 'unreachable-by-client-roles',
  notification_deliveries: 'tenant-isolated',
  notification_ops_items: 'unreachable-by-client-roles',
  notification_fixture_transitions: 'unreachable-by-client-roles',
  prd_records: 'unreachable-by-client-roles',
  prd_revisions: 'unreachable-by-client-roles',
  prd_sections: 'unreachable-by-client-roles',
  prd_section_versions: 'unreachable-by-client-roles',
  prd_chats: 'unreachable-by-client-roles',
  prd_messages: 'unreachable-by-client-roles',
  prd_drafts: 'unreachable-by-client-roles',
  prd_questions: 'unreachable-by-client-roles',
  prd_question_prerequisites: 'unreachable-by-client-roles',
  prd_followups: 'unreachable-by-client-roles',
  prd_answers: 'unreachable-by-client-roles',
  prd_answer_uses: 'unreachable-by-client-roles',
  prd_turns: 'unreachable-by-client-roles',
  prd_actions: 'unreachable-by-client-roles',
  prd_git_ops: 'unreachable-by-client-roles',
  prd_unknown_files: 'unreachable-by-client-roles',
  prd_grants: 'unreachable-by-client-roles',
  prd_tool_reads: 'unreachable-by-client-roles',
  prd_staged_sections: 'unreachable-by-client-roles',
  prd_staged_effects: 'unreachable-by-client-roles',
  prd_tool_commits: 'unreachable-by-client-roles',
  prd_money_config: 'unreachable-by-client-roles',
  prd_rate_versions: 'unreachable-by-client-roles',
  prd_reservations: 'unreachable-by-client-roles',
  prd_provider_events: 'unreachable-by-client-roles',
  prd_ledger_entries: 'unreachable-by-client-roles',
  prd_turn_settings: 'unreachable-by-client-roles',
  prd_check_config: 'unreachable-by-client-roles',
  prd_checks: 'unreachable-by-client-roles',
  prd_check_gaps: 'unreachable-by-client-roles',
  prd_closes: 'unreachable-by-client-roles',
  prd_close_points: 'unreachable-by-client-roles',
  screen_work: 'unreachable-by-client-roles',
  screen_work_requests: 'unreachable-by-client-roles',
  screen_flows: 'unreachable-by-client-roles',
  screens: 'unreachable-by-client-roles',
  screen_revisions: 'unreachable-by-client-roles',
  screen_criteria_skips: 'unreachable-by-client-roles',
  fuel_ledger_entries: 'unreachable-by-client-roles',
  project_credit_orders: 'unreachable-by-client-roles',
  board_items: 'unreachable-by-client-roles',
  board_item_blockers: 'unreachable-by-client-roles',
  coord_pushes: 'unreachable-by-client-roles',
  coord_threads: 'unreachable-by-client-roles',
  pm_pulls: 'unreachable-by-client-roles',
  coord_turns: 'unreachable-by-client-roles',
  coord_events: 'unreachable-by-client-roles',
  open_asks: 'unreachable-by-client-roles',
  coord_messages: 'unreachable-by-client-roles',
  coord_dev_starts: 'unreachable-by-client-roles',
  coord_actions: 'unreachable-by-client-roles',
  work_state_changes: 'unreachable-by-client-roles',
  build_stage_rules: 'unreachable-by-client-roles',
  build_stage_moves: 'unreachable-by-client-roles',
  requirement_done: 'unreachable-by-client-roles',
};

export type PolicyProblem = { code: string; detail: string };

export type MigrationFile = { name: string; text: string };

export const WRITE_GATE_EXEMPT: Readonly<Record<string, string>> = {
  complete_signup:
    'the caller holds no account row when this runs; a second completion is refused by the accounts ' +
    'primary key, and the TypeScript gate refuses a deactivated account before the call is made',
  prd_question_outcome:
    'the PRD tools write the structured outcome of the AI for a turn that prd_turn_reserve already admitted ' +
    'behind the account gate; no account acts in this call',
  prd_turn_finish:
    'the relay closes a turn that prd_turn_reserve or prd_action already admitted behind the account gate; ' +
    'no account acts in this call',
  prd_git_bind_repo:
    'the edge binds the repository after prd_open_begin already admitted the developer; no account acts in this call',
  prd_git_op_written:
    'the edge records the commit sha after prd_open_begin already admitted the developer; no account acts in this call',
  prd_git_op_pushed:
    'the edge records that main moved after prd_open_begin already admitted the developer; no account acts in this call',
  prd_git_op_fail:
    'the edge ends a turn attempt that did not land, after a turn that was already admitted; no account acts in this call',
  prd_reconcile:
    'sync applies repository history after an admitted open; no account acts in this call',
  prd_mark_diverged:
    'sync records that the repository left the fast-forward line; no account acts in this call',
  prd_grant_issue:
    'the edge issues a grant for a turn that prd_turn_reserve or prd_action already admitted; no account acts in this call',
  prd_grant_check:
    'every PRD tool checks a grant for a turn that was already admitted; no account acts in this call',
  prd_grant_tools:
    'the edge lists the tools a grant allows for a turn that was already admitted; no account acts in this call',
  read_section:
    'the PRD tools read one section for a turn that was already admitted; the grant is the gate and no account acts in this call',
  stage_section:
    'the PRD tools stage one section for a turn that was already admitted; the grant is the gate and no account acts in this call',
  propose_ready:
    'the PRD tools stage Ready to confirm for a turn that was already admitted; the grant is the gate and no account acts in this call',
  suggest_ngo_question:
    'the PRD tools stage a question for the NGO for a turn that was already admitted; the grant is the gate and no account acts in this call',
  record_outcome:
    'the PRD tools stage a side-chat outcome for a turn that prd_action already admitted; the grant is the gate and no account acts in this call',
  commit_prepare:
    'the PRD tools register one commit for a turn that was already admitted; the grant is the gate and no account acts in this call',
  prd_turn_ingest:
    'the relay records what the provider reported for a turn that prd_turn_reserve or prd_action already admitted; ' +
    'no account acts in this call',
  prd_turn_settings_record:
    'the relay records the provider settings of a turn that prd_turn_reserve or prd_action already admitted; ' +
    'no account acts in this call',
  screen_work_start:
    'the screen edge starts paid work for an account it already admitted; no account acts in this call',
  screen_work_call:
    'the screen edge asks to make one model request for work that screen_work_start already admitted; no account acts in this call',
  screen_work_settle:
    'the screen edge records what the provider reported for work that screen_work_start already admitted; no account acts in this call',
  screen_work_end:
    'the screen edge ends work that screen_work_start already admitted; no account acts in this call',
  screen_kick:
    'the database or the screen job asks for one more run of the screen job; no account acts in this call',
  screen_claim:
    'the screen job takes the next plan or drawing of a closed PRD under its own lease; no account acts in this call',
  screen_plan_save:
    'the screen job saves the plan for the attempt that screen_claim gave it; no account acts in this call',
  screen_draw_save:
    'the screen job saves a drawing for the attempt that screen_claim gave it; no account acts in this call',
  screen_unit_call:
    'the screen job asks if the attempt that screen_claim gave it goes on; no account acts in this call',
  screen_unit_fail:
    'the screen job reports that the attempt that screen_claim gave it failed; no account acts in this call',
  screen_commit_claim:
    'the screen job takes the next drawing to commit under its own lease; no account acts in this call',
  screen_commit_written:
    'the screen job records a commit under the token that screen_commit_claim gave it; no account acts in this call',
  screen_commit_landed:
    'the screen job records a landed commit under the token that screen_commit_claim gave it; no account acts in this call',
  coord_raise_ask:
    'the coordinator turn raises an ask for the assigned volunteer of the project, whom it reads in the same call; no account acts in this call',
  coord_push_step:
    'the coordinator turn applies the standing push of the assigned volunteer, which coord_set_push admitted behind the account gate; no account acts in this call',
  coord_board_apply:
    'the Linear webhook mirrors a board change after its signature is verified; no account acts in this call',
  coord_turn_claim:
    'the coordinator turn claims its own lease and wake events; no account acts in this call',
  coord_turn_finish:
    'the coordinator turn posts the unreported board actions and its reply and releases its own lease; no account acts in this call',
  coord_turn_fail:
    'the coordinator turn returns its own events to the inbox after a failure; no account acts in this call',
  claim_notification_deliveries:
    'the notification pass leases the due deliveries of one event, which an admitted write queued; no account acts in this call',
  apply_delivery_results:
    'the notification pass records what the mail server answered for the deliveries it leased; no account acts in this call',
  settle_build_completion:
    'the completion check moves an online project to complete as the system when its gate holds; no account acts in this call',
  mark_requirement_done:
    'the system records a required PRD section as done for the completion check; no account acts in this call',
};

function matchDollarTag(sql: string, i: number): string | null {
  const slice = sql.slice(i);
  const m = /^\$[A-Za-z0-9_]*\$/.exec(slice);
  return m ? m[0] : null;
}

function readSingleQuote(sql: string, i: number): { text: string; next: number } {
  let out = sql[i];
  let n = i + 1;
  while (n < sql.length) {
    out += sql[n];
    if (sql[n] === "'") {
      if (sql[n + 1] === "'") {
        out += sql[n + 1];
        n += 2;
        continue;
      }
      return { text: out, next: n + 1 };
    }
    n += 1;
  }
  return { text: out, next: n };
}

export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === '$') {
      const tag = matchDollarTag(sql, i);
      if (tag !== null) {
        const end = sql.indexOf(tag, i + tag.length);
        if (end === -1) {
          current += sql.slice(i);
          break;
        }
        current += sql.slice(i, end + tag.length);
        i = end + tag.length;
        continue;
      }
    }
    if (c === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      current += ' ';
      i = end === -1 ? sql.length : end;
      continue;
    }
    if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      current += ' ';
      i = end === -1 ? sql.length : end + 2;
      continue;
    }
    if (c === "'") {
      const quoted = readSingleQuote(sql, i);
      current += quoted.text;
      i = quoted.next;
      continue;
    }
    if (c === ';') {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      i += 1;
      continue;
    }
    current += c;
    i += 1;
  }
  const trimmed = current.trim();
  if (trimmed) statements.push(trimmed);
  return statements;
}

function collapse(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim();
}

function namesIn(list: string, prefix: string): string[] {
  return list
    .split(',')
    .map((part) => part.trim())
    .map((part) => {
      const lowered = part.toLowerCase();
      const rest = lowered.startsWith(prefix) ? part.slice(prefix.length).trim() : part;
      const quoted = /^"([^"]+)"/.exec(rest);
      return quoted ? quoted[1] : rest.replace(/\(.*$/, '').trim();
    })
    .filter((part) => part.length > 0);
}

function publicIdent(stmt: string, before: RegExp): string | null {
  const match = before.exec(stmt);
  if (!match) return null;
  const rest = stmt.slice(match[0].length);
  const quoted = /^"([A-Za-z_][A-Za-z0-9_]*)"/.exec(rest);
  if (quoted) return quoted[1];
  const bare = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(rest);
  return bare ? bare[1] : null;
}

export function isTautologicalUsing(expr: string): boolean {
  const normalised = expr.replace(/\s+/g, ' ').trim().toLowerCase();
  const stripped = normalised.replace(/^\(+/, '').replace(/\)+$/, '').trim();
  return stripped === 'true' || stripped === '1=1';
}

function usingNamesAuthOrViewer(expr: string): boolean {
  return /\bauth\.uid\s*\(/i.test(expr) || /public\.viewer_[A-Za-z_][A-Za-z0-9_]*\s*\(/i.test(expr);
}

function usingExpression(statement: string): string | null {
  const folded = collapse(statement);
  const match = /\busing\s*\(/i.exec(folded);
  if (!match) return null;
  const start = match.index + match[0].length - 1;
  let depth = 0;
  for (let i = start; i < folded.length; i += 1) {
    if (folded[i] === '(') depth += 1;
    else if (folded[i] === ')') {
      depth -= 1;
      if (depth === 0) return folded.slice(start + 1, i).trim();
    }
  }
  return null;
}

function publicFunctionCalls(expr: string): string[] {
  const found: string[] = [];
  const pattern = /public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  for (const match of expr.matchAll(pattern)) {
    found.push(`public.${match[1]}`);
  }
  return found;
}

function functionNameOf(statement: string): string | null {
  const match = /\bon\s+function\s+public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/i.exec(statement);
  return match ? `public.${match[1]}` : null;
}

type TablePrivs = Map<string, Set<string>>;

type DefinerFn = {
  viewer: boolean;
  definer: boolean;
  searchPath: boolean;
  revokedPublic: boolean;
  executeRoles: Set<string>;
};

const WRITE_PRIVS = new Set(['insert', 'update', 'delete', 'truncate', 'references', 'trigger', 'all']);
const CLIENT_EXECUTE_ROLES = new Set(['anon', 'authenticated', 'public']);

function privsOf(byTable: Map<string, TablePrivs>, table: string, role: string): Set<string> {
  let roles = byTable.get(table);
  if (!roles) {
    roles = new Map();
    byTable.set(table, roles);
  }
  let privs = roles.get(role);
  if (!privs) {
    privs = new Set();
    roles.set(role, privs);
  }
  return privs;
}

function equalSet(left: Set<string>, expected: readonly string[]): boolean {
  if (left.size !== expected.length) return false;
  return expected.every((item) => left.has(item));
}

function recordPolicyUsing(
  problems: PolicyProblem[],
  name: string,
  table: string,
  using: string,
): void {
  if (isTautologicalUsing(using)) {
    problems.push({
      code: 'policy-tautological-using',
      detail: `${table} policy ${name} uses a tautology (${using})`,
    });
  } else if (!usingNamesAuthOrViewer(using)) {
    problems.push({
      code: 'policy-using-no-auth',
      detail: `${table} policy ${name} using does not name auth.uid() or a public.viewer_ function`,
    });
  }
  for (const fn of publicFunctionCalls(using)) {
    if (!fn.startsWith('public.viewer_')) {
      problems.push({
        code: 'policy-non-viewer-function',
        detail: `policy ${name} on ${table} calls ${fn}, which is not public.viewer_…`,
      });
    }
  }
}

export function scanTenantMigrations(files: readonly MigrationFile[]): PolicyProblem[] {
  const tables = new Set<string>();
  const rls = new Set<string>();
  const policies = new Map<string, { name: string; using: string }[]>();
  const grants: Map<string, TablePrivs> = new Map();
  const definers = new Map<string, DefinerFn>();
  const baselineAnon = new Set<string>();
  const baselineAuthenticated = new Set<string>();
  const baselineServiceRole = new Set<string>();
  const problems: PolicyProblem[] = [];

  const dropTable = (table: string): void => {
    tables.delete(table);
    rls.delete(table);
    policies.delete(table);
    grants.delete(table);
    baselineAnon.delete(table);
    baselineAuthenticated.delete(table);
    baselineServiceRole.delete(table);
  };

  const ordered = [...files].sort((a, b) => a.name.localeCompare(b.name));
  for (const file of ordered) {
    for (const raw of splitSqlStatements(file.text)) {
      const stmt = collapse(raw);
      const lower = stmt.toLowerCase();

      if (/^alter\s+default\s+privileges\b/i.test(stmt)) {
        problems.push({ code: 'alter-default-privileges', detail: stmt });
        continue;
      }

      if (/^grant\b/i.test(stmt) && /\bon\s+all\s+tables\b/i.test(stmt)) {
        problems.push({ code: 'grant-all-tables', detail: stmt });
        continue;
      }

      if (/^grant\b/i.test(stmt) && /\bto\s+public\b/i.test(stmt)) {
        problems.push({ code: 'grant-to-public', detail: `grant to public: ${stmt}` });
        continue;
      }

      if (/^grant\b/i.test(lower) && /\bto\b[\s\S]*\banon\b/i.test(lower)) {
        problems.push({ code: 'grant-to-anon', detail: `grant to anon: ${stmt}` });
      }

      const created = publicIdent(stmt, /^create\s+table(?:\s+if\s+not\s+exists)?\s+public\./i);
      if (created) {
        tables.add(created);
        continue;
      }

      const droppedTable = publicIdent(stmt, /^drop\s+table(?:\s+if\s+exists)?\s+public\./i);
      if (droppedTable) {
        dropTable(droppedTable);
        continue;
      }

      const enabled = publicIdent(stmt, /^alter\s+table\s+public\./i);
      if (enabled && /\benable\s+row\s+level\s+security\b/i.test(stmt)) {
        rls.add(enabled);
        continue;
      }
      if (enabled && /\bdisable\s+row\s+level\s+security\b/i.test(stmt)) {
        rls.delete(enabled);
        continue;
      }
      if (enabled && /\bforce\s+row\s+level\s+security\b/i.test(stmt) && !/\bno\s+force\s+row\s+level\s+security\b/i.test(stmt)) {
        problems.push({
          code: 'force-row-level-security',
          detail: `force row level security on ${enabled}`,
        });
        continue;
      }

      const droppedPolicy = /^drop\s+policy(?:\s+if\s+exists)?\s+(\S+)\s+on\s+public\./i.exec(stmt);
      if (droppedPolicy) {
        const table = publicIdent(stmt, /^drop\s+policy(?:\s+if\s+exists)?\s+\S+\s+on\s+public\./i);
        if (table) {
          const list = (policies.get(table) ?? []).filter((policy) => policy.name !== droppedPolicy[1]);
          policies.set(table, list);
        }
        continue;
      }

      const alteredPolicy = /^alter\s+policy\s+(\S+)\s+on\s+public\./i.exec(stmt);
      if (alteredPolicy) {
        const table = publicIdent(stmt, /^alter\s+policy\s+\S+\s+on\s+public\./i);
        const using = usingExpression(stmt);
        if (table && using !== null) {
          const list = policies.get(table) ?? [];
          const existing = list.find((policy) => policy.name === alteredPolicy[1]);
          if (existing) existing.using = using;
          recordPolicyUsing(problems, alteredPolicy[1], table, using);
        }
        continue;
      }

      const policy = /^create\s+policy\s+(\S+)\s+on\s+public\./i.exec(stmt);
      if (policy) {
        const table = publicIdent(stmt, /^create\s+policy\s+\S+\s+on\s+public\./i);
        if (!table) continue;
        const name = policy[1];
        const using = usingExpression(stmt) ?? '';
        if (/\bto\s+anon\b/i.test(stmt)) {
          problems.push({ code: 'policy-to-anon', detail: `policy ${name} on ${table} is to anon` });
        }
        if (/\bfor\s+all\b/i.test(stmt)) {
          problems.push({ code: 'policy-for-all', detail: `policy ${name} on ${table} is for all` });
        }
        const list = policies.get(table) ?? [];
        list.push({ name, using });
        policies.set(table, list);
        recordPolicyUsing(problems, name, table, using);
        continue;
      }

      const createdFn = /^create(?:\s+or\s+replace)?\s+function\s+public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/i.exec(stmt);
      if (createdFn) {
        const short = createdFn[1];
        const name = `public.${short}`;
        const viewer = short.startsWith('viewer_');
        const definer = /\bsecurity\s+definer\b/i.test(stmt);
        if (viewer || definer) {
          definers.set(name, {
            viewer,
            definer,
            searchPath: /set\s+search_path\s*=\s*''/i.test(stmt),
            revokedPublic: false,
            executeRoles: new Set(),
          });
        }
        continue;
      }

      const droppedFn = publicIdent(stmt, /^drop\s+function(?:\s+if\s+exists)?\s+public\./i);
      if (droppedFn) {
        definers.delete(`public.${droppedFn}`);
        continue;
      }

      if (/^revoke\s+execute\s+on\s+function\b/i.test(stmt)) {
        const name = functionNameOf(stmt);
        const fn = name ? definers.get(name) : undefined;
        if (fn) {
          const from = /\bfrom\s+(.+)$/i.exec(stmt)?.[1] ?? '';
          const roles = from.split(',').map((role) => role.trim().toLowerCase());
          if (roles.includes('public')) fn.revokedPublic = true;
          for (const role of roles) fn.executeRoles.delete(role);
        }
        continue;
      }

      if (/^grant\s+execute\s+on\s+function\b/i.test(stmt)) {
        const name = functionNameOf(stmt);
        const fn = name ? definers.get(name) : undefined;
        if (fn) {
          const to = /\bto\s+(.+)$/i.exec(stmt)?.[1] ?? '';
          for (const role of to.split(',').map((part) => part.trim().toLowerCase())) {
            if (role) fn.executeRoles.add(role);
          }
        }
        continue;
      }

      const grantTable = /^grant\s+(.+?)\s+on\s+(?:table\s+)?(.+?)\s+to\s+(.+)$/i.exec(stmt);
      if (grantTable && !/\bon\s+function\b/i.test(stmt) && !/\bon\s+all\s+tables\b/i.test(stmt)) {
        const privileges = grantTable[1].split(',').map((p) => p.trim().toLowerCase());
        const tableNames = namesIn(grantTable[2], 'public.');
        const roles = grantTable[3].split(',').map((r) => r.trim().toLowerCase());
        for (const table of tableNames) {
          for (const role of roles) {
            const set = privsOf(grants, table, role);
            for (const priv of privileges) set.add(priv);
          }
        }
        continue;
      }

      const revokeTable = /^revoke\s+(.+?)\s+on\s+(?:table\s+)?(.+?)\s+from\s+(.+)$/i.exec(stmt);
      if (revokeTable && !/\bon\s+function\b/i.test(stmt)) {
        const privileges = revokeTable[1].split(',').map((p) => p.trim().toLowerCase());
        const tableNames = namesIn(revokeTable[2], 'public.');
        const roles = revokeTable[3].split(',').map((r) => r.trim().toLowerCase());
        const all = privileges.length === 1 && privileges[0] === 'all';
        for (const table of tableNames) {
          for (const role of roles) {
            if (all) {
              grants.get(table)?.delete(role);
              if (role === 'anon') baselineAnon.add(table);
              if (role === 'authenticated') baselineAuthenticated.add(table);
              if (role === 'service_role') baselineServiceRole.add(table);
            } else {
              const set = grants.get(table)?.get(role);
              if (set) for (const priv of privileges) set.delete(priv);
            }
          }
        }
      }
    }
  }

  if (tables.size === 0) {
    throw new Error('tenant catalog scan found no public table');
  }

  for (const table of tables) {
    if (!(table in TENANT_CATALOG)) {
      problems.push({ code: 'undeclared-table', detail: `create table public.${table} is absent from TENANT_CATALOG` });
    }
  }
  for (const table of Object.keys(TENANT_CATALOG)) {
    if (!tables.has(table)) {
      problems.push({ code: 'missing-table', detail: `TENANT_CATALOG names ${table} but no migration creates it` });
    }
  }

  for (const [table, posture] of Object.entries(TENANT_CATALOG)) {
    if (!tables.has(table)) continue;
    if (!baselineAnon.has(table) || !baselineAuthenticated.has(table) || !baselineServiceRole.has(table)) {
      problems.push({
        code: 'no-baseline-revoke',
        detail: `${table} has no revoke all from anon, authenticated, service_role after create table`,
      });
    }
    const roleGrants = grants.get(table) ?? new Map();
    const anon = roleGrants.get('anon') ?? new Set();
    if (anon.size > 0) {
      problems.push({
        code: 'anon-privilege',
        detail: `${table} still grants ${[...anon].join(', ')} to anon`,
      });
    }
    const serviceRole = roleGrants.get('service_role') ?? new Set();
    for (const priv of serviceRole) {
      if (WRITE_PRIVS.has(priv)) {
        problems.push({
          code: 'service-role-write',
          detail: `${table} still grants ${priv} to service_role`,
        });
        break;
      }
    }
    if (posture === 'tenant-isolated') {
      if (!rls.has(table)) {
        problems.push({ code: 'isolated-no-rls', detail: `${table} is tenant-isolated but never enables row level security` });
      }
      const authenticated = roleGrants.get('authenticated') ?? new Set();
      if (!equalSet(authenticated, ['select'])) {
        problems.push({
          code: 'isolated-wrong-privileges',
          detail: `${table} is tenant-isolated but authenticated holds {${[...authenticated].join(', ')}} rather than {select}`,
        });
      }
      const tablePolicies = policies.get(table) ?? [];
      if (tablePolicies.length === 0) {
        problems.push({ code: 'isolated-no-policy', detail: `${table} is tenant-isolated but has no create policy` });
      }
    } else {
      const remaining = roleGrants.get('authenticated');
      if (remaining && remaining.size > 0) {
        problems.push({
          code: 'unreachable-client-grant',
          detail: `${table} is unreachable-by-client-roles but still grants ${[...remaining].join(', ')} to authenticated`,
        });
      }
    }
  }

  for (const [name, fn] of definers) {
    if (fn.viewer && !fn.definer) {
      problems.push({ code: 'viewer-not-definer', detail: `${name} is a viewer_ function without security definer` });
    }
    if (fn.viewer && !fn.searchPath) {
      problems.push({ code: 'viewer-search-path', detail: `${name} is a viewer_ function without set search_path = ''` });
    }
    if (fn.viewer && !fn.revokedPublic) {
      problems.push({ code: 'viewer-no-revoke', detail: `${name} is a viewer_ function without revoke execute from public` });
    }
    if (fn.viewer && !fn.executeRoles.has('authenticated')) {
      problems.push({
        code: 'viewer-no-execute-grant',
        detail: `${name} is a viewer_ function without execute granted to authenticated`,
      });
    }
    if (fn.definer && !fn.viewer && !fn.revokedPublic) {
      problems.push({ code: 'definer-no-revoke', detail: `${name} is a security definer function without revoke execute from public` });
    }
    if (fn.definer && !fn.viewer) {
      for (const role of fn.executeRoles) {
        if (!CLIENT_EXECUTE_ROLES.has(role)) continue;
        // Realtime evaluates this as the signed-in caller. It is the only such definer.
        if (
          name === 'public.prd_can_listen' &&
          role === 'authenticated' &&
          fn.searchPath &&
          fn.revokedPublic &&
          fn.executeRoles.size === 1
        ) {
          continue;
        }
        problems.push({
          code: 'definer-client-execute',
          detail: `${name} grants execute to ${role}; non-viewer definers stay service_role only`,
        });
      }
    }
  }

  for (const [table, list] of policies) {
    for (const policy of list) {
      for (const fn of publicFunctionCalls(policy.using)) {
        if (fn.startsWith('public.viewer_') && !definers.has(fn)) {
          problems.push({
            code: 'policy-missing-function',
            detail: `policy ${policy.name} on ${table} calls ${fn}, which was dropped`,
          });
        }
      }
    }
  }

  return problems;
}

type WriteGateFn = {
  definer: boolean;
  stable: boolean;
  gated: boolean;
  auditMutation: boolean;
  executeRoles: Set<string>;
  revokedPublic: boolean;
};

function functionHeader(statement: string): string {
  const asDollar = /\sas\s+\$/.exec(statement);
  return asDollar ? statement.slice(0, asDollar.index) : statement;
}

export function scanWriteGateSql(files: readonly MigrationFile[]): PolicyProblem[] {
  const fns = new Map<string, WriteGateFn>();
  const problems: PolicyProblem[] = [];
  const ordered = [...files].sort((a, b) => a.name.localeCompare(b.name));
  for (const file of ordered) {
    for (const raw of splitSqlStatements(file.text)) {
      const stmt = collapse(raw);

      const createdFn = /^create(?:\s+or\s+replace)?\s+function\s+public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/i.exec(stmt);
      if (createdFn) {
        const short = createdFn[1];
        const name = `public.${short}`;
        const header = functionHeader(stmt);
        const previous = fns.get(name);
        const isReplace = /^create\s+or\s+replace\s+function\b/i.test(stmt);
        fns.set(name, {
          definer: /\bsecurity\s+definer\b/i.test(header),
          stable: /\b(stable|immutable)\b/i.test(header),
          gated: /public\.assert_account_active\s*\(/i.test(stmt),
          auditMutation: /\bupdate\s+public\.audit_events\b/i.test(stmt) || /\bdelete\s+from\s+public\.audit_events\b/i.test(stmt),
          executeRoles: isReplace ? new Set(previous?.executeRoles ?? []) : new Set(),
          revokedPublic: isReplace ? (previous?.revokedPublic ?? false) : false,
        });
        continue;
      }

      const droppedFn = publicIdent(stmt, /^drop\s+function(?:\s+if\s+exists)?\s+public\./i);
      if (droppedFn) {
        fns.delete(`public.${droppedFn}`);
        continue;
      }

      if (/^revoke\s+execute\s+on\s+function\b/i.test(stmt)) {
        const name = functionNameOf(stmt);
        const fn = name ? fns.get(name) : undefined;
        if (fn) {
          const from = /\bfrom\s+(.+)$/i.exec(stmt)?.[1] ?? '';
          for (const role of from.split(',').map((part) => part.trim().toLowerCase())) {
            if (role) fn.executeRoles.delete(role);
            if (role === 'public') fn.revokedPublic = true;
          }
        }
        continue;
      }

      if (/^grant\s+execute\s+on\s+function\b/i.test(stmt)) {
        const name = functionNameOf(stmt);
        const fn = name ? fns.get(name) : undefined;
        if (fn) {
          const to = /\bto\s+(.+)$/i.exec(stmt)?.[1] ?? '';
          for (const role of to.split(',').map((part) => part.trim().toLowerCase())) {
            if (role) fn.executeRoles.add(role);
          }
        }
      }
    }
  }

  for (const [name, fn] of fns) {
    const short = name.slice('public.'.length);
    if (fn.definer && !fn.stable && fn.executeRoles.has('service_role') && !fn.gated && !(short in WRITE_GATE_EXEMPT)) {
      problems.push({
        code: 'definer-no-write-gate',
        detail: `${name} is reachable by service_role and does not call public.assert_account_active`,
      });
    }
    if (fn.auditMutation) {
      problems.push({
        code: 'audit-mutation-in-definer',
        detail: `${name} updates or deletes public.audit_events`,
      });
    }
  }
  return problems;
}

export function tenantCatalogProblems(migrationsDir?: string): PolicyProblem[] {
  const dir = migrationsDir ?? join(REPO_ROOT, 'supabase', 'migrations');
  let names: string[];
  try {
    names = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();
  } catch (error) {
    throw new Error(
      `tenant catalog scan could not read migrations under ${dir}: ${(error as Error).message}`,
    );
  }
  if (names.length === 0) {
    throw new Error(`tenant catalog scan found no migration under ${dir}`);
  }
  const files = names.map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
  return [...scanTenantMigrations(files), ...scanWriteGateSql(files)];
}

export function scanIdentityPermanence(files: readonly MigrationFile[]): PolicyProblem[] {
  const triggers = new Map<string, string>();
  const bodies = new Map<string, string>();
  const ordered = [...files].sort((a, b) => a.name.localeCompare(b.name));
  for (const file of ordered) {
    for (const raw of splitSqlStatements(file.text)) {
      const stmt = collapse(raw);
      const createdFn = /^create(?:\s+or\s+replace)?\s+function\s+public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/i.exec(stmt);
      if (createdFn) {
        bodies.set(createdFn[1].toLowerCase(), stmt);
        continue;
      }
      const droppedFn = publicIdent(stmt, /^drop\s+function(?:\s+if\s+exists)?\s+public\./i);
      if (droppedFn) {
        bodies.delete(droppedFn.toLowerCase());
        continue;
      }
      const created = /^create\s+trigger\s+([A-Za-z_][A-Za-z0-9_]*)\b/i.exec(stmt);
      if (created && /\bbefore\s+delete\b/i.test(stmt) && /\bon\s+auth\.identities\b/i.test(stmt)) {
        triggers.set(created[1].toLowerCase(), stmt);
        continue;
      }
      const dropped = /^drop\s+trigger(?:\s+if\s+exists)?\s+([A-Za-z_][A-Za-z0-9_]*)\s+on\s+auth\.identities\b/i.exec(
        stmt,
      );
      if (dropped) triggers.delete(dropped[1].toLowerCase());
    }
  }
  if (triggers.size === 0) {
    return [
      {
        code: 'identity-permanence-missing',
        detail: 'no migration creates a before delete trigger on auth.identities',
      },
    ];
  }
  const problems: PolicyProblem[] = [];
  for (const [name, stmt] of triggers) {
    if (!/\bwhen\s*\([^)]*pg_trigger_depth\s*\(\s*\)\s*=\s*0/i.test(stmt)) {
      problems.push({
        code: 'identity-permanence-unguarded',
        detail: `trigger ${name} on auth.identities has no when (pg_trigger_depth() = 0)`,
      });
    }
    const executed = /\bexecute\s+(?:function|procedure)\s+public\.([A-Za-z_][A-Za-z0-9_]*)\s*\(/i.exec(stmt);
    const fnName = executed?.[1]?.toLowerCase();
    const body = fnName ? (bodies.get(fnName) ?? '') : '';
    if (!/'github'/i.test(body) || !/'volunteer'/i.test(body) || !/\braise\s+exception\b/i.test(body)) {
      problems.push({
        code: 'identity-permanence-empty-body',
        detail: `trigger ${name} resolves to a function whose body does not name github, volunteer and raise exception`,
      });
    }
  }
  return problems;
}

export function scanAuditAppendOnly(files: readonly MigrationFile[]): PolicyProblem[] {
  const triggers = new Map<string, 'row' | 'truncate'>();
  const writeGrants: string[] = [];
  const ordered = [...files].sort((a, b) => a.name.localeCompare(b.name));
  for (const file of ordered) {
    for (const raw of splitSqlStatements(file.text)) {
      const stmt = collapse(raw);
      const created = /^create\s+trigger\s+([A-Za-z_][A-Za-z0-9_]*)\b/i.exec(stmt);
      if (created && /\bon\s+public\.audit_events\b/i.test(stmt)) {
        const name = created[1].toLowerCase();
        if (/\bbefore\s+update\s+or\s+delete\b/i.test(stmt)) triggers.set(name, 'row');
        if (/\bbefore\s+truncate\b/i.test(stmt)) triggers.set(name, 'truncate');
        continue;
      }
      const dropped = /^drop\s+trigger(?:\s+if\s+exists)?\s+([A-Za-z_][A-Za-z0-9_]*)\s+on\s+public\.audit_events\b/i.exec(
        stmt,
      );
      if (dropped) {
        triggers.delete(dropped[1].toLowerCase());
        continue;
      }
      const grant = /^grant\s+(.+?)\s+on\s+(?:table\s+)?(.+?)\s+to\s+(.+)$/i.exec(stmt);
      if (grant && !/\bon\s+function\b/i.test(stmt)) {
        const tables = namesIn(grant[2], 'public.');
        if (!tables.includes('audit_events')) continue;
        const privileges = grant[1].split(',').map((part) => part.trim().toLowerCase());
        const roles = grant[3].split(',').map((part) => part.trim().toLowerCase());
        const write = privileges.some((priv) => priv === 'insert' || priv === 'update' || priv === 'delete' || priv === 'truncate' || priv === 'all');
        if (write) {
          for (const role of roles) writeGrants.push(`${privileges.join(',')} to ${role}`);
        }
      }
      const revoke = /^revoke\s+(.+?)\s+on\s+(?:table\s+)?(.+?)\s+from\s+(.+)$/i.exec(stmt);
      if (revoke && !/\bon\s+function\b/i.test(stmt)) {
        const tables = namesIn(revoke[2], 'public.');
        if (!tables.includes('audit_events')) continue;
        const privileges = revoke[1].split(',').map((part) => part.trim().toLowerCase());
        if (privileges.length === 1 && privileges[0] === 'all') writeGrants.length = 0;
      }
    }
  }
  const problems: PolicyProblem[] = [];
  const kinds = new Set(triggers.values());
  if (!kinds.has('row')) {
    problems.push({
      code: 'audit-no-row-trigger',
      detail: 'no migration creates a before update or delete trigger on public.audit_events',
    });
  }
  if (!kinds.has('truncate')) {
    problems.push({
      code: 'audit-no-truncate-trigger',
      detail: 'no migration creates a before truncate trigger on public.audit_events',
    });
  }
  for (const grant of writeGrants) {
    problems.push({
      code: 'audit-write-grant',
      detail: `public.audit_events is granted ${grant}`,
    });
  }
  return problems;
}

export function auditAppendOnlyProblems(migrationsDir?: string): PolicyProblem[] {
  const dir = migrationsDir ?? join(REPO_ROOT, 'supabase', 'migrations');
  let names: string[];
  try {
    names = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();
  } catch (error) {
    throw new Error(
      `audit append-only scan could not read migrations under ${dir}: ${(error as Error).message}`,
    );
  }
  if (names.length === 0) {
    throw new Error(`audit append-only scan found no migration under ${dir}`);
  }
  const files = names.map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
  return scanAuditAppendOnly(files);
}

export function identityPermanenceProblems(migrationsDir?: string): PolicyProblem[] {
  const dir = migrationsDir ?? join(REPO_ROOT, 'supabase', 'migrations');
  let names: string[];
  try {
    names = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();
  } catch (error) {
    throw new Error(
      `identity permanence scan could not read migrations under ${dir}: ${(error as Error).message}`,
    );
  }
  if (names.length === 0) {
    throw new Error(`identity permanence scan found no migration under ${dir}`);
  }
  const files = names.map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
  return scanIdentityPermanence(files);
}
