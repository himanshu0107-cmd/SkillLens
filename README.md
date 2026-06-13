# SkillLens 🎯

> **AI-powered career readiness app for CSE students** — Know your gaps. Grow your career.

Built with React Native (Expo), Firebase, and Google Gemini AI.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 Google Sign-In | Firebase Auth with Google OAuth |
| 👤 Profile Setup | 3-step wizard: personal info, career goal, skills |
| 🏠 Home Dashboard | Score card, skill gap preview, daily AI tip |
| 📄 Resume Analyzer | AI scores your resume out of 100 with feedback |
| 📊 Skill Gap Analysis | 6 missing skills with why + free resource links |
| 🗺️ 12-Week Roadmap | Personalised week-by-week learning plan |
| ✅ Progress Tracking | Mark weeks complete — saved to Firestore |
| 👤 Profile Screen | Stats, skills, edit profile, sign out |

---

## 🛠️ Tech Stack

- **Framework**: React Native + Expo (managed workflow)
- **Navigation**: React Navigation v6
- **Auth**: Firebase Google Sign-In (`expo-auth-session`)
- **Database**: Firebase Firestore
- **AI**: Google Gemini 1.5 Flash (REST API)
- **State**: React Context API
- **Icons**: `@expo/vector-icons` (Ionicons)

---

## 🚀 Setup Instructions

### 1. Clone & install dependencies

```bash
git clone <your-repo-url>
cd SkillLens
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env` with your keys:

| Key | Where to get it |
|---|---|
| `EXPO_PUBLIC_GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `EXPO_PUBLIC_FIREBASE_*` | Firebase Console → Project Settings |
| `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` | Google Cloud Console → Credentials |

### 3. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable **Authentication** → Sign-in method → **Google**
4. Enable **Firestore Database** (start in test mode for dev)
5. Copy config values to your `.env`

### 4. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services → Credentials**
3. Create OAuth 2.0 Client IDs for:
   - **Web** (required for Expo Go)
   - **Android** (use `com.skilllens.app`)
   - **iOS** (use `com.skilllens.app`)
4. Add `https://auth.expo.io/@your-expo-username/skilllens` to authorized redirect URIs

### 5. Run the app

```bash
# Start Expo dev server
npx expo start

# Run on Android
npx expo start --android

# Run on iOS (macOS only)
npx expo start --ios
```

---

## 📁 Project Structure

```
SkillLens/
├── App.js                    # Root entry point
├── app.json                  # Expo config
├── .env.example              # Environment variables template
└── src/
    ├── constants/
    │   ├── colors.js         # Design system colors
    │   └── prompts.js        # Gemini AI prompts + skill/goal options
    ├── context/
    │   ├── AuthContext.js    # Firebase auth state
    │   └── UserContext.js    # Firestore user profile state
    ├── services/
    │   ├── firebase.js       # Firestore CRUD operations
    │   └── gemini.js         # Gemini REST API calls
    ├── navigation/
    │   └── AppNavigator.js   # Stack + Bottom Tab navigator
    ├── components/
    │   ├── SkillChip.js      # Multi-select skill chip
    │   ├── ScoreCard.js      # Circular resume score display
    │   ├── WeekCard.js       # Learning path week card
    │   └── LoadingSpinner.js # Animated loading indicator
    └── screens/
        ├── OnboardingScreen.js     # Google Sign-In
        ├── ProfileSetupScreen.js   # 3-step profile wizard
        ├── HomeScreen.js           # Dashboard
        ├── ResumeAnalyzerScreen.js # AI resume scoring
        ├── SkillGapScreen.js       # Skill gap analysis
        ├── LearningPathScreen.js   # 12-week roadmap
        └── ProfileScreen.js        # User profile + stats
```

---

## 🗄️ Firestore Data Structure

```
users/{uid}
  ├── name: string
  ├── college: string
  ├── branch: string
  ├── year: string
  ├── skills: string[]
  ├── goal: string
  ├── resumeScore: number
  └── updatedAt: timestamp

progress/{uid}/weeks/{weekId}
  ├── completed: boolean
  └── completedAt: timestamp | null
```

---

## 🤖 Gemini API Usage

All AI calls use `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`

| Feature | Prompt Output |
|---|---|
| Resume Analyzer | JSON: `{ score, strengths[], improvements[], missingKeywords[], summary }` |
| Skill Gap | JSON: `{ missingSkills[{ skill, why, resource, priority }] }` |
| Learning Path | JSON: `{ roadmap[{ week, topic, tasks[], resource, estimatedHours }] }` |
| Daily Tip | JSON: `{ tip, category }` |

---

## 🔮 Roadmap (Next Steps)

- [ ] PDF resume upload with `expo-document-picker`
- [ ] Push notifications for daily tips
- [ ] Offline caching with `AsyncStorage`
- [ ] Progress analytics charts (`react-native-chart-kit`)
- [ ] Dark mode support
- [ ] Job board / internship matching
- [ ] Interview prep Q&A with Gemini

---

## 📄 License

MIT © SkillLens 2024
