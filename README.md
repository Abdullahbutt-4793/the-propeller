# THE PROPELLER (v1.0 AI)

**The AI-Powered Career Acceleration & Opportunity Matching Platform**

## What this project does

THE PROPELLER is a unified career intelligence platform for ambitious university students who want better access to global research, internship, scholarship, and tech opportunities.

### The real problem it solves
Many students have strong potential but face:
- fragmented opportunity information,
- generic AI feedback,
- unclear eligibility requirements,
- and no structured roadmap to become competitive.

### Who it is for
- University students
- Students from Pakistani universities such as PIEAS, NUST, FAST, and similar institutions
- Applicants targeting scholarships, internships, research programs, and tech roles

## Live deployed URL

**Live Application:** [https://the-propeller.ai.studio](https://the-propeller.ai.studio)

Raw URL: `https://the-propeller.ai.studio`

## Features

- **Complete Profile Intelligence**  
  Parses raw CV text, extracts skills, benchmarks knowledge level, checks live eligibility, and maps a strong career trajectory.

- **Opportunity Finder & Program Verifier**  
  Searches for opportunities and stores verified findings in a persistent memory pool.

- **Career Roadmap Generator**  
  Builds a phased, week-by-week roadmap based on the user's target goal and available study time.

- **Skills Gap Analyzer**  
  Compares the profile against target roles and highlights missing skills with learning resources.

- **Job Readiness Coach**  
  Analyzes job descriptions, supports cover letter preparation, and helps with mock interview prep.

- **Personal Growth Advisor**  
  Suggests high-leverage actions such as LinkedIn optimization and undergraduate research.

- **Grader / Demo Bypass**  
  Provides one-click demo access so evaluators can test the app instantly.

## AI feature

The main AI feature is **Contextual Intelligence**.

Instead of using one generic prompt for everything, the app uses stage-based AI reasoning tailored to the student's profile and target opportunity. It also uses search-grounded reasoning to work with real-time verified data from Google Search, ensuring all opportunity recommendations are current and accurate.

### What it does
- Reads the student profile once
- Extracts structured information from CV text
- Evaluates skills and eligibility
- Recommends opportunities
- Generates an execution roadmap
- Produces career guidance and interview prep

### Analyze complete profile 

Run a 6-section evaluation:
1. Extracted Skills
2. Knowledge Level Assessment
3. Eligibility Scan
4. Skill Boost Plan
5. Market Positioning Comparison
6. The 95th Percentile Path

Base your reasoning on the extracted profile and real-time verified data.

## Tools, Services, and AI Models Used

| Category | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Backend** | Express.js (Node.js runtime) |
| **Database** | Google Cloud Firestore (Collections: users, profiles, opportunities) |
| **AI Model** | Gemini Flash (High-throughput, low-latency, tool-calling support) |
| **Innovation** | Google Search Grounding for live data verification |

## Screenshots

<img width="1088" height="525" alt="Screenshot 2026-07-27 155449" src="https://github.com/user-attachments/assets/65823b2e-ee3f-41dc-bf30-102ed4b90a92" />

<img width="1902" height="922" alt="Screenshot 2026-07-27 155416" src="https://github.com/user-attachments/assets/7aacaa4f-95f6-4d09-aa19-24e1586e8147" />

<img width="1917" height="971" alt="Screenshot 2026-07-27 155343" src="https://github.com/user-attachments/assets/8e866f93-e494-482a-989c-1cf695b159f5" />

<img width="1872" height="905" alt="Screenshot 2026-07-27 155505" src="https://github.com/user-attachments/assets/af9b47e4-df2c-40f2-82d7-200e1728f9bb" />

<img width="1861" height="862" alt="Screenshot 2026-07-27 155527" src="https://github.com/user-attachments/assets/413d5ffe-1ed5-4f0a-95e9-806130c517fc" />

<img width="1861" height="862" alt="Screenshot 2026-07-27 155527" src="https://github.com/user-attachments/assets/6fce8764-fe21-46c8-9fd8-48ef87711f17" />

<img width="1883" height="896" alt="Screenshot 2026-07-27 155617" src="https://github.com/user-attachments/assets/8d5d2a63-3121-4e98-b0ad-cb3f7e955283" />

<img width="1000" height="1777" alt="Screenshot 2026-07-27 155809" src="https://github.com/user-attachments/assets/25b8f6a7-bc06-421c-acac-fa4cef2302d0" />

<img width="1070" height="1722" alt="Screenshot 2026-07-27 160047" src="https://github.com/user-attachments/assets/cd838b23-8d78-4e10-beb5-a8bed5a1523e" />

<img width="1031" height="1740" alt="Screenshot 2026-07-27 160107" src="https://github.com/user-attachments/assets/5d23ce0f-bbce-4c48-bf4f-ee0597336cf4" />

<img width="1037" height="1725" alt="Screenshot 2026-07-27 160134" src="https://github.com/user-attachments/assets/76728eab-8907-498f-82ac-6acfbeb54158" />

<img width="1037" height="1725" alt="Screenshot 2026-07-27 160155" src="https://github.com/user-attachments/assets/f6ffd80e-a739-4666-8792-132d01db024b" />

<img width="1015" height="1687" alt="Screenshot 2026-07-27 160453" src="https://github.com/user-attachments/assets/699324a3-e75a-4ff2-aa86-d3a33d448145" />

<img width="1023" height="1721" alt="Screenshot 2026-07-27 160633" src="https://github.com/user-attachments/assets/24831d92-3d26-441f-ad68-e7f6893c12b6" />

<img width="1000" height="1618" alt="Screenshot 2026-07-27 160648" src="https://github.com/user-attachments/assets/fd641974-49c9-4df9-905b-c8cd584a2991" />

<img width="1040" height="1680" alt="Screenshot 2026-07-27 160702" src="https://github.com/user-attachments/assets/a6048747f1e8-4b2e-9c3e-8e1f-5f8c6d9a2b1e" />

## How to Use the App

THE PROPELLER is designed for a seamless, guided experience.

1. **Get Started:** Upon landing, click **"Skip Login — Grader / Demo Access"** to immediately access the platform without creating an account.

2. **Set Up Your Profile:** Complete the 3-step intake form. Input your university, skills, and career goal.

3. **Launch Intelligence:** On the Dashboard, click **"Launch Profile Intelligence."** The AI will analyze your CV, rank your knowledge level, scan for eligible opportunities, and identify specific skill gaps.

4. **Explore Modules:**
   - **CV Analyzer:** For granular, line-by-line feedback.
   - **Opportunity Finder:** Browse personalized opportunities. Click **"Lock In This Goal"** on any entry to signal your intent to the system.
   - **Career Roadmap:** Generates a week-by-week plan toward your locked goal.
   - **Skills Gap Analyzer:** View your specific gap-closing resources.
   - **Job Readiness Coach:** Paste job descriptions for interview prep.

## How to Run the Project

### For Evaluators (Quick Access)

The fastest way to evaluate the platform:

1. Visit the live application: **[https://the-propeller.ai.studio](https://the-propeller.ai.studio)**
2. Click **"Skip Login — Grader / Demo Access"** on the landing page
3. Complete the demo profile to instantly access all platform features

### For Local Development

If you wish to review the source code or run the application locally:

#### Prerequisites
- Node.js 18+ and npm
- Google Gemini API key
- Google Cloud Firestore credentials (optional, for database persistence)

#### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Abdullahbutt-4793/the-propeller.git
   cd the-propeller
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment:**
   Create a `.env.local` file in the root directory and add your credentials:
   ```
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_GEMINI_MODEL_NAME=gemini-2.5-flash
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Access:** Open `http://localhost:5173` in your browser

6. **Build for production:**
   ```bash
   npm run build
   npm run preview
   ```

### Backend (Optional)
If running the backend locally:
```bash
cd backend
npm install
npm start
```

The backend API will run on the configured port (default: 5000).

---

**Ready to evaluate?** Start with the live link above for the fastest, no-setup experience. All features are accessible via the "Grader / Demo Access" button.
