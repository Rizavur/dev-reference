/** Topic: authentication vs authorization: who you are vs what you may do. */
import {
  Analogy,
  Callout,
  CheckGates,
  CodeBlock,
  DataTable,
  MistakeGrid,
  type Gate,
  type GateScenario,
  type Mistake,
} from '../../components/ui';
import type { Topic } from '../types';

function Hotel() {
  return (
    <>
      <Analogy>
        At a hotel, the front desk checks your passport: that’s <b>authentication</b>, proving you are who you say. Your
        key card opens room 1204 and the gym but not the penthouse: that’s <b>authorization</b>, deciding what you may
        do. The desk always comes before the key card.
      </Analogy>
      <DataTable
        head={['', 'Authentication (AuthN)', 'Authorization (AuthZ)']}
        rows={[
          ['Question', 'Who are you?', 'What may you do?'],
          ['Proven by', 'Password, passkey, Singpass, OTP', 'Roles, permissions, policies'],
          ['Fails with', <><b>401</b> Unauthorized</>, <><b>403</b> Forbidden</>],
          ['Tokens', 'ID token (OpenID Connect)', 'Access token with scopes (OAuth 2.0)'],
          ['Changes', 'Rarely: you are still you', 'Often: roles granted and removed'],
        ]}
      />
      <Callout title="401 Is Misnamed">
        <p>
          HTTP 401 “Unauthorized” really means <i>unauthenticated</i>: we don’t know who you are. 403 “Forbidden” is the
          true “not authorized”: we know who you are, and the answer is no.
        </p>
      </Callout>
    </>
  );
}

type Case = 'none' | 'expired' | 'member' | 'admin' | 'other';

const GATES: readonly Gate[] = [
  { name: 'Authentication', asks: 'Is there a valid, unexpired token? Who is it?' },
  { name: 'Authorization', asks: 'Does this user have orders:delete?' },
  { name: 'Ownership', asks: 'Is order 42 in this user’s company?' },
];

const CASES: Readonly<Record<Case, GateScenario>> = {
  none: { label: 'No token', item: 'DELETE /orders/42 with no Authorization header', failsAt: 0, reason: '401 Unauthorized: we don’t know who you are. Log in first.' },
  expired: { label: 'Expired', item: 'DELETE /orders/42 with a token that expired an hour ago', failsAt: 0, reason: '401 Unauthorized: the token is no longer valid. Refresh it and retry.' },
  member: { label: 'Member', item: 'Logged in as Ana, role: member', failsAt: 1, reason: '403 Forbidden: we know it’s Ana, but members can’t delete orders. Retrying won’t help.' },
  other: { label: 'Wrong company', item: 'Logged in as Ben, role: admin at another company', failsAt: 2, reason: '403 Forbidden (or 404, to avoid revealing the order exists): admins can delete orders, but not this one.' },
  admin: { label: 'Admin', item: 'Logged in as Cara, role: admin at the order’s company', failsAt: null, reason: '204 No Content: authenticated, permitted and the order is hers to delete.' },
};

function Checks() {
  return (
    <>
      <Analogy>Every request walks past the front desk, then the key-card reader, then the room number check.</Analogy>
      <CheckGates label="Request" itemLabel="Request" gates={GATES} scenarios={CASES} initial="member" />
      <DataTable
        head={['Status', 'Means', 'Client Should']}
        rows={[
          [<b>401</b>, 'Not authenticated (missing, invalid or expired credentials)', 'Log in or refresh the token, then retry'],
          [<b>403</b>, 'Authenticated, but not allowed', 'Show “no access”; retrying won’t help'],
          [<b>404</b>, 'Sometimes used instead of 403', 'Hides that someone else’s resource exists'],
        ]}
      />
    </>
  );
}

function InYourStack() {
  return (
    <>
      <Analogy>Two guards at two doors: the first checks ID, the second checks the guest list for this room.</Analogy>
      <CodeBlock
        label="TypeScript · NestJS: authenticate globally, authorize per route"
        code={`
          // roles.decorator.ts
          export const Roles = Reflector.createDecorator<string[]>();

          // roles.guard.ts — authorization (runs after the global auth guard has set req.user)
          @Injectable()
          export class RolesGuard implements CanActivate {
            constructor(private readonly reflector: Reflector) {}

            canActivate(ctx: ExecutionContext): boolean {
              const required = this.reflector.get(Roles, ctx.getHandler());
              if (!required) return true;
              const { user } = ctx.switchToHttp().getRequest();
              return required.includes(user.role);      // false → 403 Forbidden
            }
          }

          // orders.controller.ts
          @Delete(':id')
          @Roles(['admin'])
          @UseGuards(RolesGuard)
          async remove(@Param('id') id: string, @CurrentUser() user: User) {
            // Ownership: always scope the query to the user's company
            await this.orders.delete({ where: { id, companyId: user.companyId } });
          }
        `}
      />
      <DataTable
        head={['Layer', 'Authentication', 'Authorization']}
        rows={[
          ['Better Auth / Singpass', 'Login, sessions, ID token', 'Organization roles plugin (Better Auth)'],
          ['NestJS', 'Global auth guard sets req.user (no user → 401)', 'Roles/permission guards (false → 403)'],
          ['Prisma', '—', <>Scope every query: <code>where: {'{ companyId }'}</code></>],
          ['AWS', 'IAM user, role or SSO sign-in', 'IAM policies (Allow / Deny)'],
          ['Frontend (Nuxt)', 'Redirect to login when there’s no session', 'Hide buttons, but never rely on it'],
        ]}
      />
    </>
  );
}

function Models() {
  return (
    <>
      <Analogy>RBAC is a staff badge colour. ABAC is a rule like “staff, during office hours, on this floor”. ReBAC is “you can enter because you’re a guest of room 1204”.</Analogy>
      <DataTable
        head={['Model', 'Decides By', 'Example', 'Good For']}
        rows={[
          ['RBAC (role-based)', 'The user’s role', 'admin can delete orders', 'Most apps; simple to reason about'],
          ['ABAC (attribute-based)', 'Attributes of user, resource, context', 'Same department and before 6pm', 'Fine-grained rules, compliance'],
          ['ReBAC (relationship-based)', 'Relationships between things', 'Editor of this doc’s folder', 'Sharing, like Google Drive'],
          ['Scopes (OAuth)', 'What the user let this app do', 'orders:read', 'Third-party and service access'],
        ]}
      />
    </>
  );
}

const MISTAKES: readonly Mistake[] = [
  { name: 'Hiding the button as security', severity: 'Critical', like: 'Taking the penthouse off the lift panel but leaving the door unlocked.', fix: 'Check permissions on the server for every request.' },
  { name: 'Checking role but not ownership', severity: 'Critical', like: 'Any guest’s key card opening any guest’s room.', fix: 'Scope queries to the user (where userId / companyId). This is IDOR, OWASP’s #1.' },
  { name: '403 for a missing login', severity: 'Medium', like: 'Telling someone with no passport they aren’t on the guest list.', fix: '401 when unauthenticated so clients know to log in or refresh.' },
  { name: 'Trusting roles sent by the client', severity: 'Critical', like: 'Letting guests write their own room number on the key card.', fix: 'Load roles server-side from the session or a signed token.' },
  { name: 'Using an ID token to call APIs', severity: 'High', like: 'Showing your passport at the gym instead of the key card.', fix: 'ID tokens prove identity to the client; send access tokens to APIs.' },
];

function Mistakes() {
  return <MistakeGrid items={MISTAKES} />;
}

function Reading() {
  return (
    <DataTable
      head={['Resource', 'Why Read It']}
      rows={[
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP Authorization Cheat Sheet</a>, 'Deny by default, check every request'],
        [<a href="https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html" target="_blank" rel="noreferrer">OWASP Authentication Cheat Sheet</a>, 'Logins, sessions and MFA done right'],
        [<a href="https://owasp.org/Top10/A01_2021-Broken_Access_Control/" target="_blank" rel="noreferrer">OWASP A01: Broken Access Control</a>, 'The most common web security flaw'],
        [<a href="https://www.rfc-editor.org/rfc/rfc9110#name-401-unauthorized" target="_blank" rel="noreferrer">RFC 9110: 401 and 403</a>, 'What the status codes officially mean'],
      ]}
    />
  );
}

const authnAuthz: Topic = {
  id: 'authn-authz',
  title: 'Authentication vs Authorization',
  shortTitle: 'AuthN vs AuthZ',
  badge: { text: 'Az', color: '#0a84ff' },
  group: 'Security',
  summary: 'Who you are vs what you may do: 401 vs 403, guards, ownership checks and RBAC.',
  updated: 'December 2026',
  sections: [
    { id: 'hotel', title: 'Front Desk and Key Card', summary: 'The difference at a glance.', keywords: 'authentication authorization authn authz difference who what 401 403 identity permission', Content: Hotel },
    { id: 'checks', title: 'Following One Request', summary: 'See which check stops it and which status code it gets.', keywords: '401 403 404 unauthorized forbidden token expired role ownership', Content: Checks },
    { id: 'stack', title: 'In Your Stack', summary: 'NestJS guards, Prisma scoping, AWS and the frontend.', keywords: 'nestjs guard roles decorator reflector prisma companyId better auth singpass iam nuxt', Content: InYourStack },
    { id: 'models', title: 'Authorization Models', summary: 'RBAC, ABAC, ReBAC and scopes.', keywords: 'rbac abac rebac role attribute relationship scopes permission model', Content: Models },
    { id: 'mistakes', title: 'Mistakes and Fixes', summary: 'Five access-control traps.', keywords: 'mistakes idor broken access control client roles id token', Content: Mistakes },
    { id: 'reading', title: 'Further Reading', summary: 'OWASP and the RFC.', keywords: 'links owasp cheat sheet rfc 9110', Content: Reading },
  ],
};

export default authnAuthz;
