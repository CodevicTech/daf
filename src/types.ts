export interface AudioSettings {
  delayTime: number; // in milliseconds (0 - 500)
  feedbackVolume: number; // 0.0 - 1.5
  micGain: number; // 1.0 - 2.0 (boost mic input)
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  lowPassFreq: number; // 200 - 20000 Hz
  highPassFreq: number; // 20 - 1000 Hz
  filterEnabled: boolean;
  inputDeviceId: string;
  outputDeviceId: string;
}

export interface PracticePassage {
  id: string;
  title: string;
  category: "Stammering Therapy" | "Tongue Twisters" | "Rhythmic Pacing" | "Daily Conversations" | "Technology" | "Environment";
  text: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface CallScenario {
  id: string;
  callerName: string;
  role: string;
  initialPrompt: string;
  responses: string[]; // List of phrases the caller might say next
}
