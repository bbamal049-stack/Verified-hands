

export enum Trade {
  // Calibration
  MOCK_TEST = 'System Calibration (Hand Wave)',
  PEN_CAPPING = 'Precision Pen Capping',
  // Physical
  SOLDERING = 'Precision Soldering',
  WELDING = 'Arc Welding',
  JOINERY = 'Wood Joinery',
  CULINARY = 'Vegetable Chopping',
  ELECTRICAL = 'Electrical Wiring',
  PLUMBING = 'Pipe Fitting',
  MASONRY = 'Brick Laying',
  // Digital
  PYTHON = 'Python Programming',
  JAVASCRIPT = 'JavaScript Algorithms',
  CPP = 'C++ Systems Programming'
}

export const isDigitalTrade = (trade: Trade): boolean => {
  return [Trade.PYTHON, Trade.JAVASCRIPT, Trade.CPP].includes(trade);
};

export type Country = 'USA' | 'UK' | 'Canada' | 'Australia' | 'India';
export const COUNTRIES: Country[] = ['USA', 'UK', 'Canada', 'Australia', 'India'];

export const SAFETY_REQUIREMENTS: Record<Trade, string[]> = {
  [Trade.MOCK_TEST]: ['Adequate Lighting', 'Unobstructed View'],
  [Trade.SOLDERING]: ['Safety Glasses'],
  [Trade.WELDING]: ['Welding Helmet', 'Leather Gloves'],
  [Trade.JOINERY]: ['Safety Glasses', 'Hearing Protection'],
  [Trade.CULINARY]: ['Clean Apron', 'Hair Restraint'],
  [Trade.ELECTRICAL]: ['Insulated Gloves', 'Safety Glasses'],
  [Trade.PLUMBING]: ['Safety Glasses', 'Gloves'],
  [Trade.MASONRY]: ['Dust Mask', 'Safety Glasses'],
  [Trade.PEN_CAPPING]: ['Eye Protection (Glasses)', 'Steady Hands'],
  [Trade.PYTHON]: ['Clear Desk', 'Single Monitor', 'Webcam On'],
  [Trade.JAVASCRIPT]: ['Clear Desk', 'Single Monitor', 'Webcam On'],
  [Trade.CPP]: ['Clear Desk', 'Single Monitor', 'Webcam On']
};

export interface StrictTask {
  id: number;
  title: string;
  instruction: string;
  failCriteria: string;
  passCriteria: string;
  timeLimit: number; // Seconds
}

export interface ExamConfiguration {
    tasks: StrictTask[];
    themeColor: string; // Hex
    backgroundImage: string; // CSS keyword
}

export interface EnvironmentScanResult {
    safe: boolean;
    reason: string;
}

// Fallback static data if AI fails
export const STRICT_TRADE_TASKS: Record<Trade, StrictTask[]> = {
  [Trade.MOCK_TEST]: [
      { id: 1, title: "Biometric Baseline", instruction: "Hold right hand steady.", failCriteria: "Movement", passCriteria: "Steady", timeLimit: 30 },
      { id: 2, title: "Motor Function", instruction: "Wave hand.", failCriteria: "No wave", passCriteria: "Wave", timeLimit: 30 }
  ],
  [Trade.PEN_CAPPING]: [
    {
      id: 1,
      title: "Initial Inspection",
      instruction: "Show the pen nib and cap aligned at exactly 180 degrees.",
      failCriteria: "Angles not aligned",
      passCriteria: "Perfect alignment",
      timeLimit: 60
    },
    {
      id: 2,
      title: "Precision Engage",
      instruction: "Cap the pen smoothly and show the closed gap.",
      failCriteria: "Fumbling",
      passCriteria: "Seamless action",
      timeLimit: 45
    }
  ],
  // ... other fallbacks can remain empty, we rely on AI generation
} as any;

export const TRADE_QUESTIONS: Record<Trade, string> = {
  [Trade.MOCK_TEST]: "Is the sky blue? (Say Yes)",
  [Trade.SOLDERING]: "What indicates a 'cold solder joint' and how do you prevent it?",
  [Trade.WELDING]: "Explain the risk of welding on galvanized steel and the necessary precautions.",
  [Trade.JOINERY]: "Why is grain direction important when gluing two pieces of wood together?",
  [Trade.CULINARY]: "What is the 'danger zone' temperature range for bacterial growth in food?",
  [Trade.ELECTRICAL]: "Explain the difference between a GFCI and an AFCI breaker.",
  [Trade.PLUMBING]: "Why must you deburr a copper pipe after cutting it?",
  [Trade.MASONRY]: "Why shouldn't you use standard mortar for firebrick installation?",
  [Trade.PEN_CAPPING]: "State the primary failure mode of a ballpoint enclosure mechanism.",
  [Trade.PYTHON]: "Explain the difference between deep copy and shallow copy.",
  [Trade.JAVASCRIPT]: "Explain the event loop and how asynchronous code is handled.",
  [Trade.CPP]: "What is a virtual destructor and why is it important?"
};

export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number; // Index 0-3
}

export interface QuizResponse {
  questions: QuizQuestion[];
}

export interface DemoVideo {
  poster: string;
  videoUrl: string;
  tips: string[];
}

export interface IdentityResult {
  match: boolean;
  confidence: number;
  reason?: string;
}

export interface GatekeeperResponse {
  status: 'PASS' | 'RETRY' | 'FAIL';
  comment: string;
  technicalRemark: string;
  chatResponse?: string;
  codeFeedback?: string;
}

export interface SecurityAuditResponse {
  cheatingDetected: boolean;
  securitySummary: string;
  mouthMovement?: boolean;
}

export interface SniperResponse {
  safe: boolean;
  reason: string;
  terminate: boolean;
}

export interface ProctorLoopResult {
  flag: boolean;
  reason: string;
  severity: 'NONE' | 'LOW' | 'HIGH' | 'CRITICAL';
  timestamp: number;
}

export interface CodingChallenge {
  title: string;
  description: string;
  constraints: string[];
}

export interface CodeGrade {
  pass: boolean;
  score: number;
  remarks: string;
  failureReason?: string;
}

export interface ExamResult {
  pass: boolean;
  score: number;
  remarks: string;
  failureReason?: string;
  timestamp: string;
  location?: GeoLocation;
  userFaceImage?: string;
  credentialId?: string;
  technicalRemarks?: string[];
  securitySummary?: string;
  detailedFeedback?: string;
  securityFlag?: boolean;
}

export interface KeyPressLog {
    key: string;
    timestamp: number;
}

export interface ActivityMetrics {
    keyPresses: number;
    mouseDistance: number;
    lastActiveTime: number;
    keyLogs: KeyPressLog[];
}

export interface DigitalExamState {
    code: string;
    metrics: ActivityMetrics;
}

export const TRADE_DEMOS: Record<Trade, DemoVideo> = {
  [Trade.MOCK_TEST]: {
      poster: "https://image.pollinations.ai/prompt/human%20waving%20hand%20hello%20gesture?width=800&height=450&nologo=true",
      videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      tips: ["Face the camera", "Wave clearly", "Smile"]
  },
  [Trade.SOLDERING]: {
    poster: "https://image.pollinations.ai/prompt/close%20up%20soldering%20circuit%20board%20safety%20glasses%20smoke?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Observe the 45-degree iron angle", "Note the shiny, concave fillet", "Watch the fume extraction placement"]
  },
  [Trade.WELDING]: {
    poster: "https://image.pollinations.ai/prompt/arc%20welding%20industrial%20sparks%20helmet%20gloves?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Check the consistent travel speed", "Notice the short arc length", "Look for proper body positioning"]
  },
  [Trade.JOINERY]: {
    poster: "https://image.pollinations.ai/prompt/woodworking%20chisel%20joinery%20hands%20sawdust?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Watch the controlled chisel strikes", "Note the grain direction alignment", "See how the workpiece is clamped"]
  },
  [Trade.CULINARY]: {
    poster: "https://image.pollinations.ai/prompt/chef%20chopping%20vegetables%20knife%20skill%20kitchen?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Look for the 'claw' hand position", "Notice the rocking motion of the knife", "Observe the clean workstation"]
  },
  [Trade.ELECTRICAL]: {
    poster: "https://image.pollinations.ai/prompt/electrician%20wiring%20panel%20screwdriver%20gloves?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Verify the lock-out/tag-out procedure", "Watch the neat wire routing", "Note the proper stripping length"]
  },
  [Trade.PLUMBING]: {
    poster: "https://image.pollinations.ai/prompt/plumber%20wrench%20pipe%20fitting%20bathroom?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Observe the flux application", "Watch the torch movement around the joint", "Note the use of heat shield"]
  },
  [Trade.MASONRY]: {
    poster: "https://image.pollinations.ai/prompt/bricklayer%20trowel%20mortar%20wall%20construction?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Watch the 'buttering' of the brick", "Note the consistent joint thickness", "Observe the frequent level checks"]
  },
  [Trade.PEN_CAPPING]: {
    poster: "https://image.pollinations.ai/prompt/ballpoint%20pen%20macro%20laboratory%20clean%20room?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Maintain 90-degree angle of insertion", "Listen for the audible click", "Do not touch the nib"]
  },
  [Trade.PYTHON]: {
    poster: "https://image.pollinations.ai/prompt/python%20coding%20monitor%20matrix%20dark?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Focus on clean indentation", "Use meaningful variable names", "Follow PEP 8 guidelines"]
  },
  [Trade.JAVASCRIPT]: {
    poster: "https://image.pollinations.ai/prompt/javascript%20code%20web%20development%20screen?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Use const/let over var", "Handle Promises correctly", "Keep functions pure where possible"]
  },
  [Trade.CPP]: {
    poster: "https://image.pollinations.ai/prompt/cpp%20programming%20code%20system%20dark%20mode?width=800&height=450&nologo=true",
    videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    tips: ["Manage memory carefully", "Use RAII principles", "Avoid raw pointers"]
  }
};

export type AppState = 'idle' | 'quiz' | 'identity-2fa' | 'live-exam' | 'analyzing' | 'result';