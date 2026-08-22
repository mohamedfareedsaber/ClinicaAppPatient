export interface DoctorPortalProfile {
  id: number;
  username: string;
  nameAr: string;
  nameEn: string;
  specialtyName: string;
  branchName: string;
  degreeName: string | null;
}

const accounts: Array<{
  username: string;
  password: string;
  profile: DoctorPortalProfile;
}> = [
  {
    username: 'doctor',
    password: '123456',
    profile: {
      id: 2,
      username: 'doctor',
      nameAr: 'د. سارة إبراهيم',
      nameEn: 'Dr. Sara Ibrahim',
      specialtyName: 'أطفال',
      branchName: 'فرع المعادي',
      degreeName: 'استشاري'
    }
  },
  {
    username: 'demo',
    password: 'demo',
    profile: {
      id: 2,
      username: 'demo',
      nameAr: 'د. سارة إبراهيم',
      nameEn: 'Dr. Sara Ibrahim',
      specialtyName: 'أطفال',
      branchName: 'فرع المعادي',
      degreeName: 'استشاري'
    }
  }
];

export function verifyDoctorCredentials(
  username: string,
  password: string
): DoctorPortalProfile | null {
  const normalized = username.trim().toLowerCase();
  const match = accounts.find(
    (account) =>
      account.username === normalized && account.password === password.trim()
  );
  return match?.profile ?? null;
}

export const doctorDemoCredentialsHint = 'doctor / 123456';
