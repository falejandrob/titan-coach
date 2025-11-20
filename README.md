# TitanCoach - AI-Powered Fitness & Nutrition App

TitanCoach is a comprehensive fitness and nutrition tracking application built with React, Firebase, and AI-powered food analysis.

## Features

### 🏋️ Workout Planning
- Personalized workout plans based on user goals
- Progress tracking with interactive charts
- Exercise completion tracking
- 10-week progressive training programs

### 🍎 Nutrition Tracking
- **100+ Food Database**: Comprehensive database with accurate nutritional information
- **AI Food Analysis**: Take a photo of your meal and get instant nutritional breakdown using Gemini AI
- **Native Camera Support**: Direct camera access on mobile devices with file upload fallback
- **Daily Tracking**: Track your meals by category (Breakfast, Lunch, Dinner, Snacks)
- **Real-time Summaries**: See your daily totals for calories, protein, carbs, and fats
- **Food Management**: Add, search, filter, and remove foods from your log

### 🔐 Authentication
- Google OAuth integration
- Secure user data with Firebase

### 📊 Dashboard
- Weekly workout overview
- Progress charts
- Macro tracking
- Personalized fitness tips

## Tech Stack

- **Frontend**: React 19, Tailwind CSS, Vite
- **Backend**: Firebase (Auth, Firestore)
- **AI**: Google Gemini AI for food analysis
- **Icons**: Lucide React
- **Charts**: Recharts
- **Deployment**: Vercel

## Getting Started

### Prerequisites
- Node.js 18+ installed
- Firebase project set up
- Gemini API key (for AI food analysis)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/falejandrob/titan-coach.git
cd titan-coach
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with your credentials:
```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
GEMINI_API_KEY=your_gemini_api_key
```

4. Run the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
```

## Project Structure

```
titan-coach/
├── api/                    # Vercel serverless functions
│   └── analyze-food.js     # AI food analysis endpoint
├── src/
│   ├── components/         # Reusable UI components
│   ├── context/           # React context providers
│   ├── data/              # Static data (food database)
│   ├── features/          # Feature modules
│   │   └── onboarding/    # User onboarding
│   ├── pages/             # Main page components
│   │   ├── DashboardPage.jsx
│   │   ├── NutritionPage.jsx
│   │   └── ProfilePage.jsx
│   ├── services/          # External service integrations
│   │   ├── firebase.js
│   │   └── planGenerator.js
│   └── utils/             # Utility functions
└── public/                # Static assets
```

## Features in Detail

### AI Food Analysis
The nutrition page uses Google's Gemini AI to analyze food photos:
1. User takes a photo or uploads an image
2. Image is sent to `/api/analyze-food` endpoint
3. AI analyzes the image and returns nutritional breakdown
4. Results are automatically added to the daily food log

### Food Database
- 100+ common foods organized by category
- Accurate nutritional information (calories, protein, carbs, fats)
- Categories: Protein, Carbohydrates, Fruits, Vegetables, Fats, Snacks, Beverages, Prepared Meals
- Search and filter capabilities

### Camera Integration
- Native camera access using `getUserMedia` API on supported devices
- Automatic fallback to file picker on devices without camera access
- Photo capture with preview before analysis

## Development

### Linting
```bash
npm run lint
```

### Building
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Acknowledgments

- Food nutritional data compiled from USDA and common food databases
- AI powered by Google Gemini
- Icons by Lucide
