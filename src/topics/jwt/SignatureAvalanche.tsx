/**
 * Change one word in the payload and watch the whole signature change.
 * The signature is like a fingerprint of the exact bytes it covers.
 */
import { useEffect, useState } from 'react';
import { signHs256 } from '../../lib/jwt';
import { SegmentedControl, type SegmentOption } from '../../components/ui';

type Role = 'reader' | 'admin';

const ROLES: readonly SegmentOption<Role>[] = [
  { value: 'reader', label: 'role: reader' },
  { value: 'admin', label: 'role: admin' },
];

const SECRET = 'correct-horse-battery-staple';
const payloadFor = (role: Role) => ({ sub: 'user_42', role, iat: 1764720000 });

export function SignatureAvalanche() {
  const [role, setRole] = useState<Role>('reader');
  const [signatures, setSignatures] = useState<Record<Role, string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([signHs256(payloadFor('reader'), SECRET), signHs256(payloadFor('admin'), SECRET)]).then(
      ([reader, admin]) => {
        if (!cancelled) setSignatures({ reader: reader.split('.')[2] ?? '', admin: admin.split('.')[2] ?? '' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const current = signatures?.[role] ?? '';
  const other = signatures?.[role === 'reader' ? 'admin' : 'reader'] ?? '';
  const changedCount = [...current].filter((ch, i) => ch !== other[i]).length;

  return (
    <div className="card avalanche">
      <SegmentedControl label="Payload role" options={ROLES} value={role} onChange={setRole} />
      <p className="sig-label">Signature</p>
      <p className="sig" aria-live="polite">
        {[...current].map((ch, i) => (
          <span key={`${role}-${i}`} className={ch !== other[i] ? 'flip' : undefined} style={{ animationDelay: `${i * 12}ms` }}>
            {ch}
          </span>
        ))}
      </p>
      {signatures && (
        <p className="outcome c-purple">
          One word changed in the payload → {changedCount} of {current.length} signature characters changed
        </p>
      )}
    </div>
  );
}
