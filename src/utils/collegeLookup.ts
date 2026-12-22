export interface CollegeLookupResult {
  name: string;
  city?: string;
  hub?: string;
  domain: string;
  source: 'directory' | 'remote';
}

interface DirectoryEntry {
  name: string;
  city?: string;
  hub?: string;
}

const PERSONAL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'aol.com',
  'zoho.com',
  'yandex.com',
]);

// Curated fast-path directory for Indian campus hubs & top global universities
const COLLEGE_DOMAIN_DIRECTORY: Record<string, DirectoryEntry> = {
  // Pune Campuses
  'mitwpu.edu.in': {
    name: 'MIT World Peace University (MIT-WPU)',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'mitpune.edu.in': {
    name: 'MIT World Peace University (MIT-WPU)',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'siu.edu.in': {
    name: 'Symbiosis International University',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'sitpune.edu.in': {
    name: 'Symbiosis Institute of Technology, Pune',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'sibmpune.edu.in': {
    name: 'Symbiosis Institute of Business Management, Pune',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'sibm.edu.in': {
    name: 'Symbiosis Institute of Business Management, Pune',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'sicsr.ac.in': {
    name: 'Symbiosis Institute of Computer Studies and Research',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'scms.edu.in': {
    name: 'Symbiosis Centre for Management Studies',
    city: 'Pune',
    hub: 'Pune · Viman Nagar',
  },
  'coep.ac.in': {
    name: 'COEP Technological University',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'coeptech.ac.in': {
    name: 'COEP Technological University',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'vit.edu': {
    name: 'Vishwakarma Institute of Technology, Pune',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'viit.ac.in': {
    name: 'Vishwakarma Institute of Information Technology',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'pict.edu': {
    name: 'Pune Institute of Computer Technology (PICT)',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'pccoepune.org': {
    name: 'Pimpri Chinchwad College of Engineering (PCCOE)',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'unipune.ac.in': {
    name: 'Savitribai Phule Pune University (SPPU)',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'flame.edu.in': {
    name: 'FLAME University, Pune',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'fergusson.edu': {
    name: 'Fergusson College, Pune',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'cumminscollege.in': {
    name: 'MKSSS Cummins College of Engineering, Pune',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },
  'iiserpune.ac.in': {
    name: 'IISER Pune',
    city: 'Pune',
    hub: 'Pune · Kothrud',
  },

  // Bengaluru Campuses
  'christuniversity.in': {
    name: 'CHRIST (Deemed to be University), Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'rvce.edu.in': {
    name: 'R.V. College of Engineering, Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'pes.edu': {
    name: 'PES University, Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'bmsce.ac.in': {
    name: 'BMS College of Engineering, Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'msrit.edu': {
    name: 'Ramaiah Institute of Technology, Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'iisc.ac.in': {
    name: 'Indian Institute of Science (IISc), Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'iiitb.ac.in': {
    name: 'IIIT Bangalore',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'iimb.ac.in': {
    name: 'IIM Bangalore',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },
  'jainuniversity.ac.in': {
    name: 'JAIN (Deemed-to-be University), Bengaluru',
    city: 'Bengaluru',
    hub: 'Bengaluru · Koramangala',
  },

  // Delhi NCR Campuses
  'du.ac.in': {
    name: 'University of Delhi',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'srcc.du.ac.in': {
    name: 'Shri Ram College of Commerce (SRCC), DU',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'ststephens.edu': {
    name: "St. Stephen's College, Delhi",
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'hinducollege.ac.in': {
    name: 'Hindu College, University of Delhi',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'hansrajcollege.ac.in': {
    name: 'Hansraj College, University of Delhi',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'iitd.ac.in': {
    name: 'IIT Delhi',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'dtu.ac.in': {
    name: 'Delhi Technological University (DTU)',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'nsut.ac.in': {
    name: 'Netaji Subhas University of Technology (NSUT)',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'iiitd.ac.in': {
    name: 'IIIT Delhi',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'jnu.ac.in': {
    name: 'Jawaharlal Nehru University (JNU)',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'ashoka.edu.in': {
    name: 'Ashoka University',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'amity.edu': {
    name: 'Amity University',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },
  'snu.edu.in': {
    name: 'Shiv Nadar University',
    city: 'Delhi NCR',
    hub: 'Delhi · North Campus',
  },

  // Mumbai Campuses
  'iitb.ac.in': {
    name: 'IIT Bombay',
    city: 'Mumbai',
  },
  'nmims.edu': {
    name: 'NMIMS University, Mumbai',
    city: 'Mumbai',
  },
  'somaiya.edu': {
    name: 'Somaiya Vidyavihar University, Mumbai',
    city: 'Mumbai',
  },
  'spit.ac.in': {
    name: 'Sardar Patel Institute of Technology (SPIT), Mumbai',
    city: 'Mumbai',
  },
  'vjti.ac.in': {
    name: 'Veermata Jijabai Technological Institute (VJTI)',
    city: 'Mumbai',
  },
  'mu.ac.in': {
    name: 'University of Mumbai',
    city: 'Mumbai',
  },
  'xaviers.edu': {
    name: "St. Xavier's College, Mumbai",
    city: 'Mumbai',
  },
  'tiss.edu': {
    name: 'Tata Institute of Social Sciences (TISS), Mumbai',
    city: 'Mumbai',
  },

  // Other Major Indian Institutes
  'iitk.ac.in': { name: 'IIT Kanpur' },
  'iitkgp.ac.in': { name: 'IIT Kharagpur' },
  'iitm.ac.in': { name: 'IIT Madras' },
  'iitr.ac.in': { name: 'IIT Roorkee' },
  'iitg.ac.in': { name: 'IIT Guwahati' },
  'iith.ac.in': { name: 'IIT Hyderabad' },
  'bits-pilani.ac.in': { name: 'BITS Pilani' },
  'hyderabad.bits-pilani.ac.in': { name: 'BITS Pilani, Hyderabad Campus' },
  'goa.bits-pilani.ac.in': { name: 'BITS Pilani, K.K. Birla Goa Campus' },
  'pilani.bits-pilani.ac.in': { name: 'BITS Pilani, Pilani Campus' },
  'vit.ac.in': { name: 'Vellore Institute of Technology (VIT)' },
  'vitstudent.ac.in': { name: 'Vellore Institute of Technology (VIT)' },
  'srmist.edu.in': { name: 'SRM Institute of Science and Technology' },
  'manipal.edu': { name: 'Manipal Academy of Higher Education (MAHE)' },
  'learner.manipal.edu': { name: 'Manipal Academy of Higher Education (MAHE)' },
  'iiit.ac.in': { name: 'IIIT Hyderabad' },
  'nitt.edu': { name: 'NIT Tiruchirappalli' },
  'nitk.edu.in': { name: 'NIT Karnataka, Surathkal' },
  'nitrkl.ac.in': { name: 'NIT Rourkela' },
  'vnit.ac.in': { name: 'VNIT Nagpur' },
  'lpu.in': { name: 'Lovely Professional University (LPU)' },
  'thapar.edu': { name: 'Thapar Institute of Engineering & Technology' },
  'annauniv.edu': { name: 'Anna University, Chennai' },
  'jadavpuruniversity.in': { name: 'Jadavpur University, Kolkata' },
  'iima.ac.in': { name: 'IIM Ahmedabad' },
  'iimc.ac.in': { name: 'IIM Calcutta' },

  // Top Global Universities
  'mit.edu': { name: 'Massachusetts Institute of Technology (MIT)' },
  'stanford.edu': { name: 'Stanford University' },
  'harvard.edu': { name: 'Harvard University' },
  'berkeley.edu': { name: 'University of California, Berkeley' },
  'ox.ac.uk': { name: 'University of Oxford' },
  'cam.ac.uk': { name: 'University of Cambridge' },
  'nus.edu.sg': { name: 'National University of Singapore (NUS)' },
};

interface RemoteUniversityRecord {
  name?: string;
  domains?: string[];
}

let remoteUniversityCache: RemoteUniversityRecord[] | null = null;
let remoteFetchPromise: Promise<RemoteUniversityRecord[] | null> | null = null;

export function extractEmailDomain(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) return null;
  const domain = trimmed.slice(atIndex + 1);
  if (!domain.includes('.') || domain.endsWith('.') || domain.startsWith('.')) {
    return null;
  }
  if (!/^[a-z0-9.-]+$/.test(domain)) return null;
  return domain;
}

export function isPersonalEmailDomain(domain: string): boolean {
  return PERSONAL_DOMAINS.has(domain.toLowerCase());
}

export function isAcademicDomain(domain: string): boolean {
  const d = domain.toLowerCase();
  return (
    d.endsWith('.edu') ||
    d.endsWith('.edu.in') ||
    d.endsWith('.ac.in') ||
    d.includes('.edu.') ||
    d.includes('.ac.') ||
    Boolean(lookupLocalDirectory(d))
  );
}

function lookupLocalDirectory(domain: string): CollegeLookupResult | null {
  const lower = domain.toLowerCase();
  if (COLLEGE_DOMAIN_DIRECTORY[lower]) {
    const entry = COLLEGE_DOMAIN_DIRECTORY[lower];
    return {
      name: entry.name,
      city: entry.city,
      hub: entry.hub,
      domain: lower,
      source: 'directory',
    };
  }

  // Match parent domains for student subdomains (e.g., student.mitwpu.edu.in -> mitwpu.edu.in)
  const parts = lower.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const candidate = parts.slice(i).join('.');
    if (COLLEGE_DOMAIN_DIRECTORY[candidate]) {
      const entry = COLLEGE_DOMAIN_DIRECTORY[candidate];
      return {
        name: entry.name,
        city: entry.city,
        hub: entry.hub,
        domain: candidate,
        source: 'directory',
      };
    }
  }
  return null;
}

async function loadRemoteUniversities(): Promise<RemoteUniversityRecord[] | null> {
  if (remoteUniversityCache) return remoteUniversityCache;
  if (remoteFetchPromise) return remoteFetchPromise;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);

  remoteFetchPromise = fetch(
    'https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json',
    { signal: controller.signal }
  )
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as unknown;
      if (!Array.isArray(data)) return null;
      remoteUniversityCache = data as RemoteUniversityRecord[];
      return remoteUniversityCache;
    })
    .catch(() => null)
    .finally(() => {
      window.clearTimeout(timer);
      remoteFetchPromise = null;
    });

  return remoteFetchPromise;
}

export async function lookupCollegeByEmail(
  email: string
): Promise<CollegeLookupResult | null> {
  const domain = extractEmailDomain(email);
  if (!domain || isPersonalEmailDomain(domain)) return null;

  const localMatch = lookupLocalDirectory(domain);
  if (localMatch) return localMatch;

  if (!isAcademicDomain(domain)) return null;

  const remoteList = await loadRemoteUniversities();
  if (!remoteList) return null;

  const matched = remoteList.find((record) => {
    if (!record?.name || !Array.isArray(record.domains)) return false;
    return record.domains.some((raw) => {
      const d = raw.trim().toLowerCase();
      return d === domain || domain.endsWith(`.${d}`);
    });
  });

  if (!matched?.name) return null;

  return {
    name: matched.name,
    domain,
    source: 'remote',
  };
}
