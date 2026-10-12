export type CoachSportId = 'fitness' | 'tennis' | 'pickleball';

export type CertificationVerificationStatus =
  | 'not_submitted'
  | 'under_review'
  | 'verified'
  | 'action_required'
  | 'expired';

export type CertificationVerificationMethod = 'issuer_registry' | 'nccp_locker';

export interface CertificationIssuer {
  id: string;
  name: string;
  country: 'CA';
}

export interface CredentialOption {
  name: string;
  level: string | null;
}

export interface IssuerOption {
  issuer: CertificationIssuer;
  verificationMethod: CertificationVerificationMethod;
  verificationLabel: string;
  credentials: readonly CredentialOption[];
}

export interface SportCertificationOption {
  id: CoachSportId;
  label: string;
  issuers: readonly IssuerOption[];
}

export interface CoachCertification {
  id: string;
  sport: CoachSportId;
  issuer: CertificationIssuer;
  credential: {
    name: string;
    type: 'coaching_certification';
    level: string | null;
    credential_number: string;
    issued_at: string;
    expires_at: string | null;
  };
  holder: {
    user_id: string | null;
    name: string;
  };
  evidence: {
    file_id: string | null;
    file_name: string | null;
  };
  submission: {
    status: 'saved_locally';
    saved_at: string;
  };
  verification: {
    status: CertificationVerificationStatus;
    method: CertificationVerificationMethod | null;
    verified_at: string | null;
  };
}

export const SPORT_CERTIFICATIONS: readonly SportCertificationOption[] = [
  {
    id: 'fitness',
    label: 'Fitness / Personal Training',
    issuers: [
      {
        issuer: { id: 'bcrpa', name: 'BCRPA', country: 'CA' },
        verificationMethod: 'issuer_registry',
        verificationLabel: 'Public BCRPA Registry',
        credentials: [
          { name: 'BCRPA Registered Personal Trainer', level: null },
        ],
      },
      {
        issuer: {
          id: 'csep',
          name: 'Canadian Society for Exercise Physiology',
          country: 'CA',
        },
        verificationMethod: 'issuer_registry',
        verificationLabel: 'CSEP credential',
        credentials: [{ name: 'CSEP-CPT', level: 'CPT' }],
      },
      {
        issuer: { id: 'canfitpro', name: 'canfitpro', country: 'CA' },
        verificationMethod: 'issuer_registry',
        verificationLabel: 'Certificate/member credential',
        credentials: [{ name: 'canfitpro PTS', level: 'PTS' }],
      },
    ],
  },
  {
    id: 'tennis',
    label: 'Tennis',
    issuers: [
      {
        issuer: {
          id: 'tennis_canada_tpa',
          name: 'Tennis Canada / TPA',
          country: 'CA',
        },
        verificationMethod: 'issuer_registry',
        verificationLabel: 'Tennis Canada Active Certified directory',
        credentials: [
          { name: 'Instructor', level: 'Instructor' },
          { name: 'Club Professional 1', level: 'CP1' },
          { name: 'Club Professional 2', level: 'CP2' },
          { name: 'Club Professional 3', level: 'CP3' },
          { name: 'Coach 2', level: 'Coach 2' },
          { name: 'Coach 3', level: 'Coach 3' },
          { name: 'Coach 4', level: 'Coach 4' },
          { name: 'Coach 5', level: 'Coach 5' },
        ],
      },
    ],
  },
  {
    id: 'pickleball',
    label: 'Pickleball',
    issuers: [
      {
        issuer: {
          id: 'pickleball_canada_nccp',
          name: 'Pickleball Canada / NCCP',
          country: 'CA',
        },
        verificationMethod: 'nccp_locker',
        verificationLabel: 'NCCP Locker transcript',
        credentials: [
          {
            name: 'NCCP Pickleball Level 1 – Community Instruction',
            level: '1',
          },
          {
            name: 'NCCP Pickleball Level 2 – Instructor',
            level: '2',
          },
          {
            name: 'NCCP Pickleball Level 3 – Coach',
            level: '3',
          },
        ],
      },
    ],
  },
] as const;

export const emptyCertification: CoachCertification | null = null;

export function getSportCertification(sport: CoachSportId) {
  return SPORT_CERTIFICATIONS.find(option => option.id === sport)!;
}
