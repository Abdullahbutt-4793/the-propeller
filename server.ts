import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini client lazily or safely
  const getGenAI = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is missing.');
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Centralized Helper for Gemini API calls with automatic retry on 429 errors
  const normalizeModelName = (inputModel?: string): string => {
    const raw = (inputModel || '').trim().toLowerCase();
    if (
      !raw ||
      raw.includes('2.5-flash') ||
      raw.includes('2.0-flash') ||
      raw.includes('1.5-flash') ||
      raw === 'gemini-flash'
    ) {
      return 'gemini-3.6-flash';
    }
    if (raw.includes('lite') || raw.includes('flash-lite')) {
      return 'gemini-3.1-flash-lite';
    }
    return inputModel || 'gemini-3.6-flash';
  };

  const DEFAULT_GEMINI_MODEL = normalizeModelName(process.env.GEMINI_MODEL);

  const parseGeminiJson = (rawText: string | undefined, fallback: any = {}) => {
    if (!rawText) return fallback;
    let cleaned = rawText.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    try {
      return JSON.parse(cleaned);
    } catch (err) {
      console.error('Failed to parse Gemini JSON output:', err);
      return fallback;
    }
  };

  const callGemini = async (params: {
    contents: any;
    config?: any;
    model?: string;
  }) => {
    const ai = getGenAI();
    const model = normalizeModelName(params.model || DEFAULT_GEMINI_MODEL);

    const executeCall = async () => {
      return await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
    };

    let attempts = 0;
    const maxAttempts = 3;
    let delayMs = 2000;

    while (attempts < maxAttempts) {
      try {
        attempts++;
        return await executeCall();
      } catch (error: any) {
        const errorStr = String(error?.message || error || '');
        const is429 =
          error?.status === 429 ||
          errorStr.includes('429') ||
          errorStr.includes('RESOURCE_EXHAUSTED') ||
          errorStr.includes('quota');

        if (is429 && attempts < maxAttempts) {
          console.warn(`Gemini 429 rate limit error encountered (Attempt ${attempts}/${maxAttempts}). Retrying in ${delayMs / 1000}s...`);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          delayMs *= 2; // exponential backoff
          continue;
        }
        throw error;
      }
    }
    throw new Error('Gemini API call failed after max retries.');
  };

  // API 1: CV Analyzer Endpoint
  app.post('/api/analyze-cv', async (req, res) => {
    try {
      const { cvText, targetContext, profile } = req.body;

      if (!cvText || cvText.trim().length === 0) {
        return res.status(400).json({ error: 'CV text is required for analysis.' });
      }

      const systemInstruction = `You are a high-stakes, direct, and honest career advisor and recruiter who specializes in evaluating candidates from Pakistani universities (e.g. NUST, FAST, LUMS, UET, COMSATS, GIKI, IBA, etc.) aiming for top-tier global opportunities (FAANG/Big Tech, US/European Fully Funded Master's/PhD Scholarships like Fulbright, Erasmus Mundus, DAAD, GSOC, Global Remote Internships, and Research Fellowships).

Provide an unfiltered, constructive, high-impact critique. Do not give generic praise. Be honest about weak bullet points, vague descriptions, lack of quantified metrics, formatting issues, and missing industry keywords.

Structure your response clearly with markdown formatting using headers, bullet points, and code/quote blocks where appropriate:

1. **OVERALL IMPACT SCORE**: Give a score out of 100 with a 2-sentence rationale.
2. **STRENGTHS & HIGH LIGHTS**: What stands out positively.
3. **CRITICAL WEAKNESSES & RED FLAGS**: Brutally honest feedback on weak action verbs, unquantified statements, or missing evidence of impact.
4. **PAKISTANI UNIVERSITY CONTEXT & GLOBAL POSITIONING**: Specific guidance on how to translate local university projects/GPA/societies into compelling international highlights.
5. **ACTIONABLE LINE-BY-LINE REWRITES**: Provide 3 before-and-after bullet point rewrites to showcase how to quantify metrics and use strong power verbs.
6. **KEYWORD & SKILLS CHECKLIST**: Missing technical/domain keywords based on their career goal.`;

      const prompt = `Candidate Profile:
- Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department & Year: ${profile?.department || 'CS/SE'} (${profile?.yearOfStudy || 'Undergraduate'})
- Skills: ${(profile?.skills || []).join(', ')}
- Target Career Goal: ${profile?.careerGoal || targetContext || 'Global Tech / Graduate Opportunity'}

Target Context / Focus: ${targetContext || 'Global Tech & Scholarship Standards'}

Submitted CV Text:
"""
${cvText}
"""

Please provide a comprehensive, honest, and actionable CV analysis.`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ analysis: response.text });
    } catch (error: any) {
      console.error('Error analyzing CV:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to analyze CV. Please try again.',
      });
    }
  });

  // API 1B: Complete Profile Intelligence Endpoint (Unified Analysis)
  app.post('/api/complete-profile-intelligence', async (req, res) => {
    const { cvText, profile } = req.body;
    const effectiveCv = cvText || profile?.cvText || '';

    if (!effectiveCv || effectiveCv.trim().length === 0) {
      return res.status(400).json({ error: 'CV content is required for Complete Profile Intelligence.' });
    }

    try {
      const prompt = `You are a world-class talent intelligence system and senior recruiter evaluating a student from a Pakistani university (${profile?.university || 'Pakistani University'}, Year: ${profile?.yearOfStudy || 'Undergraduate'}, Dept: ${profile?.department || 'Computer Science'}).
Candidate Stated Goal: ${profile?.careerGoal || 'Top Global Tech / Graduate Scholarship / Software Engineering'}
Candidate Available Hours/Week: ${profile?.hoursPerWeek || 10} hrs/week
Stated Profile Skills: ${(profile?.skills || []).join(', ')}

CV Text Content:
"""
${effectiveCv}
"""

Run a comprehensive evaluation covering ALL 6 SECTIONS:

1. EXTRACTED SKILLS: Parse actual skills, tools, frameworks, and languages explicitly mentioned or demonstrated in the CV text. For each skill, rate level as "Beginner" (basic mention), "Intermediate" (applied in projects/coursework), or "Advanced" (quantified impact/complex usage). Cite exact evidence from CV text.

2. KNOWLEDGE LEVEL ASSESSMENT: Provide an honest overall percentile estimate (e.g., 78) comparing this student to peers at their year level in Pakistan applying to international opportunities. Give a clear headline and detailed reasoning explaining strengths and vulnerabilities.

3. ELIGIBILITY SCAN: Assess eligibility for current open opportunities across 5 key categories (Research, Internship, Hackathon, Scholarship, Free Course / Cert). Rate eligibility match (0-100), status ("Eligible", "Conditional", or "Gap to Bridge"), deadline, and why fit or gap.

4. SKILL BOOST PLAN: Identify 3-4 significant skill gaps for their target career goal. For EACH gap, recommend:
   - One exact specific free YouTube channel or video series
   - One specific practice website (e.g. LeetCode, HackerRank, Kaggle, freeCodeCamp)
   - One specific free course or certification
   - Estimated hours to close this gap and weeks needed at candidate's ${profile?.hoursPerWeek || 10} hours/week pace.

5. MARKET POSITIONING COMPARISON: Analyze current job market demand for their stated career goal (${profile?.careerGoal || 'Software Engineer'}). Return:
   - Skills currently most in-demand right now
   - Skills projected to rise in demand over the next 1-2 years
   - Which of these skills the student already possesses vs which are missing
   - Concise market outlook summary.

6. THE 95TH PERCENTILE PATH: Provide a ranked list of 3-5 specific, named high-leverage actions (e.g. "Publish a Benchmark Paper on Hugging Face", "Build an Open-Source CLI Tool with 100+ GitHub Stars", "Win a National Hackathon") that would push this student into the top 1-5% of candidates in their field.

Respond ONLY with valid structured JSON conforming strictly to the requested schema.`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummary: { type: Type.STRING },
              extractedSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skillName: { type: Type.STRING },
                    category: { type: Type.STRING },
                    level: { type: Type.STRING },
                    evidenceFromCv: { type: Type.STRING },
                  },
                  required: ['skillName', 'category', 'level', 'evidenceFromCv'],
                },
              },
              knowledgeAssessment: {
                type: Type.OBJECT,
                properties: {
                  percentileAhead: { type: Type.NUMBER },
                  headline: { type: Type.STRING },
                  reasoning: { type: Type.STRING },
                  keyStrengths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  keyVulnerabilities: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['percentileAhead', 'headline', 'reasoning', 'keyStrengths', 'keyVulnerabilities'],
              },
              eligibilityScan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    title: { type: Type.STRING },
                    organization: { type: Type.STRING },
                    matchScore: { type: Type.NUMBER },
                    eligibilityStatus: { type: Type.STRING },
                    whyFitOrGap: { type: Type.STRING },
                    officialUrl: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                  },
                  required: ['category', 'title', 'organization', 'matchScore', 'eligibilityStatus', 'whyFitOrGap'],
                },
              },
              skillBoostPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gapSkillName: { type: Type.STRING },
                    youtubeChannelOrSeries: { type: Type.STRING },
                    practiceWebsite: { type: Type.STRING },
                    freeCourseOrCert: { type: Type.STRING },
                    estimatedHoursToClose: { type: Type.NUMBER },
                    weeksToCloseAtUserPace: { type: Type.STRING },
                  },
                  required: ['gapSkillName', 'youtubeChannelOrSeries', 'practiceWebsite', 'freeCourseOrCert', 'estimatedHoursToClose', 'weeksToCloseAtUserPace'],
                },
              },
              marketPositioning: {
                type: Type.OBJECT,
                properties: {
                  targetRole: { type: Type.STRING },
                  currentInDemandSkills: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  projectedRisingSkills1To2Years: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  skillsPossessedByStudent: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  skillsMissingInStudentProfile: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  marketOutlookSummary: { type: Type.STRING },
                },
                required: ['targetRole', 'currentInDemandSkills', 'projectedRisingSkills1To2Years', 'skillsPossessedByStudent', 'skillsMissingInStudentProfile', 'marketOutlookSummary'],
              },
              topPercentilePath: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    rank: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    description: { type: Type.STRING },
                    impactScore: { type: Type.NUMBER },
                    effortRequired: { type: Type.STRING },
                    whyItPushesTo95thPercentile: { type: Type.STRING },
                  },
                  required: ['rank', 'title', 'category', 'description', 'impactScore', 'effortRequired', 'whyItPushesTo95thPercentile'],
                },
              },
            },
            required: [
              'overallSummary',
              'extractedSkills',
              'knowledgeAssessment',
              'eligibilityScan',
              'skillBoostPlan',
              'marketPositioning',
              'topPercentilePath',
            ],
          },
          temperature: 0.5,
        },
      });

      const intelligenceData = parseGeminiJson(response.text, {});
      return res.json(intelligenceData);
    } catch (error: any) {
      console.error('Error in Complete Profile Intelligence:', error?.message || error);
      return res.status(500).json({
        error: error?.message || 'Failed to generate Complete Profile Intelligence. Please try again.',
      });
    }
  });

  // API 2: Opportunity Finder Endpoint
  app.post('/api/find-opportunities', async (req, res) => {
    try {
      const { profile, categoryFilter, verifiedPrograms, profileAnalysis } = req.body;

      let verifiedProgramsContext = '';
      if (Array.isArray(verifiedPrograms) && verifiedPrograms.length > 0) {
        verifiedProgramsContext = `\n\nAlso consider these previously verified programs the student has confirmed exist: ${JSON.stringify(
          verifiedPrograms.map((p: any) => ({
            name: p.name,
            sourceURL: p.sourceURL,
            category: p.category,
            eligibility: p.eligibility,
            deadline: p.deadline,
          }))
        )}`;
      }

      let profileAnalysisContext = '';
      if (profileAnalysis) {
        if (profileAnalysis.extractedSkills) {
          profileAnalysisContext += `\nVerified Profile Skills (Do NOT re-extract): ${profileAnalysis.extractedSkills.map((s: any) => `${s.skillName} (${s.level})`).join(', ')}`;
        }
        if (profileAnalysis.eligibilityScan) {
          profileAnalysisContext += `\nPrior Eligibility Scan Ground Truth: ${JSON.stringify(profileAnalysis.eligibilityScan)}`;
        }
      }

      const prompt = `You are a research analyst. For this student's profile, search for and screen REAL, CURRENTLY OPEN opportunities across these categories: Research positions, Internships, Data entry and remote micro-jobs, Hackathons and competitions, Scholarships, Free Courses & Perks, Earning Opportunities, and Skill-building courses worth pursuing.

Profile:
- Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department: ${profile?.department || 'CS/Engineering'} (${profile?.yearOfStudy || '3rd Year'})
- Skills: ${(profile?.skills || []).join(', ')}
- Career Goal: ${profile?.careerGoal || 'Tech & Higher Education'}
- Hours/Week Available: ${profile?.hoursPerWeek || 10}
- Personal Target Deadline: ${profile?.personalDeadline || 'Upcoming months'}${profileAnalysisContext}
- Filter Category Requested: ${categoryFilter || 'All'}${verifiedProgramsContext}

Use the candidate's verified skills and eligibility scan results provided above as fixed ground truth—do NOT re-derive or re-assess their skills or basic eligibility from scratch.

For each result found:
1. Verify the deadline is not already passed
2. Verify the source looks legitimate, not a scam or expired listing
3. If a course or certification is suggested, note whether it is free, paid, or has real industry recognition
4. Include the actual source URL

CRITICAL REQUIREMENTS FOR RESULTS:
1. "sourceVerified": Set to "Yes" if verified, or "Unverified" if not fully verified.

2. Every opportunity MUST include a "priorityTier" field with one of these EXACT values:
   - "HIGH PRIORITY - APPLY NOW"
   - "WORTH BUILDING TOWARD"
   - "LONG SHOT - KEEP ON RADAR"

3. Mandatory Category Requirement: You MUST include at least 2 opportunities in the category "Events, Seminars & Expos".

4. Allowed values for "type": "Scholarship", "Hackathon", "Internship", "Research", "Fellowship", "Open Source", "Free Courses & Perks", "Earning Opportunities", "Events, Seminars & Expos", "Course / Certification", "Micro-Job / Remote".

Return a strictly formatted JSON array containing 6 opportunity objects with the following schema:
[
  {
    "id": "opp-1",
    "title": "Title of opportunity",
    "type": "Scholarship" | "Hackathon" | "Internship" | "Research" | "Fellowship" | "Open Source" | "Events, Seminars & Expos" | "Course / Certification" | "Micro-Job / Remote",
    "organization": "Host Org / University / Company",
    "location": "e.g. Fully Funded / Europe / USA / Global Remote / Pakistan",
    "eligibility": "Clear eligibility criteria",
    "deadline": "Month/Year or Upcoming Date",
    "matchScore": 95,
    "priorityTier": "HIGH PRIORITY - APPLY NOW" | "WORTH BUILDING TOWARD" | "LONG SHOT - KEEP ON RADAR",
    "sourceVerified": "Yes" | "Unverified",
    "whyFit": "1-2 sentences explaining why this matches their specific skills, deadline, and career goal",
    "actionSteps": ["Step 1...", "Step 2...", "Step 3..."],
    "officialUrl": "Actual source URL"
  }
]`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                type: { type: Type.STRING },
                organization: { type: Type.STRING },
                location: { type: Type.STRING },
                eligibility: { type: Type.STRING },
                deadline: { type: Type.STRING },
                matchScore: { type: Type.NUMBER },
                priorityTier: { type: Type.STRING },
                sourceVerified: { type: Type.STRING },
                whyFit: { type: Type.STRING },
                actionSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                officialUrl: { type: Type.STRING },
              },
              required: ['id', 'title', 'type', 'organization', 'location', 'eligibility', 'deadline', 'matchScore', 'priorityTier', 'sourceVerified', 'whyFit', 'actionSteps'],
            },
          },
          temperature: 0.5,
        },
      });

      const opportunities = parseGeminiJson(response.text, []);
      res.json({ opportunities });
    } catch (error: any) {
      console.error('Error finding opportunities:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to find opportunities. Please try again.',
      });
    }
  });

  // API 3: Career Roadmap Endpoint
  app.post('/api/generate-roadmap', async (req, res) => {
    try {
      const { profile, lockedGoal, profileAnalysis } = req.body;

      let goalContext = '';
      if (lockedGoal) {
        goalContext = `\n- Locked Goal Title: ${lockedGoal.title}\n- Target Host / Organization: ${lockedGoal.organization || 'Target Host'}\n- Target Deadline: ${lockedGoal.deadline || 'Upcoming'}\n- Eligibility Requirements: ${lockedGoal.eligibility || 'Standard'}`;
      }

      let profileAnalysisContext = '';
      if (profileAnalysis) {
        if (profileAnalysis.extractedSkills) {
          profileAnalysisContext += `\n- Verified Extracted Skills: ${profileAnalysis.extractedSkills.map((s: any) => `${s.skillName} (${s.level})`).join(', ')}`;
        }
        if (profileAnalysis.skillBoostPlan) {
          profileAnalysisContext += `\n- Identified Skill Boost Gaps: ${profileAnalysis.skillBoostPlan.map((s: any) => s.gapSkillName).join(', ')}`;
        }
      }

      const systemInstruction = `You are a strategic career planner for ambitious university students in Pakistan. You create realistic, highly structured, week-by-week execution plans that account for their available study hours per week, current academic year, skill gaps, and target deadline. Do NOT re-request or re-extract skills or eligibility — use the profileAnalysis and locked goal context as absolute ground truth.`;

      const prompt = `Create a custom week-by-week career roadmap based on this student profile:
- Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department & Year: ${profile?.department || 'CS/SE'} (${profile?.yearOfStudy || '3rd Year'})
- Skills: ${(profile?.skills || []).join(', ')}
- Target Career Goal: ${profile?.careerGoal || 'Tech Career & Higher Education'}
- Available Commitment: ${profile?.hoursPerWeek || 10} hours per week
- Target Deadline Date: ${profile?.personalDeadline || '6 months from now'}

Generate a breakdown spanning 6 key phases / weeks (or milestones leading up to their deadline).

Also suggest exactly 3 adjacent job roles ("alternativePaths") the student could pivot into using their current core skills. For each role, provide:
- role: adjacent job title
- realisticReason: a 1-line reason why it is realistic given their current skill set
- roadmapAdjustment: what specific shift or changes would be needed in their roadmap to pursue it instead

Return JSON formatted as:
{
  "summary": "1-2 sentence high-level strategy for achieving this goal",
  "totalWeeksEstimate": 6,
  "weeklyPhases": [
    {
      "weekNumber": 1,
      "title": "Phase 1: Foundation & Gap Identification",
      "theme": "Core Fundamentals & Portfolio Prep",
      "goals": ["Goal 1", "Goal 2"],
      "keyResources": ["Resource / Course name 1", "Resource 2"],
      "deliverables": ["Deliverable / Output 1", "Output 2"]
    }
  ],
  "alternativePaths": [
    {
      "role": "Role Title",
      "realisticReason": "One line explaining why realistic with current core skills",
      "roadmapAdjustment": "What needs to change in roadmap to pursue this instead"
    }
  ]
}`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              totalWeeksEstimate: { type: Type.NUMBER },
              weeklyPhases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    weekNumber: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    theme: { type: Type.STRING },
                    goals: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    keyResources: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    deliverables: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['weekNumber', 'title', 'theme', 'goals', 'keyResources', 'deliverables'],
                },
              },
              alternativePaths: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    realisticReason: { type: Type.STRING },
                    roadmapAdjustment: { type: Type.STRING },
                  },
                  required: ['role', 'realisticReason', 'roadmapAdjustment'],
                },
              },
            },
            required: ['summary', 'totalWeeksEstimate', 'weeklyPhases', 'alternativePaths'],
          },
          temperature: 0.6,
        },
      });

      const roadmapData = parseGeminiJson(response.text, {});
      res.json(roadmapData);
    } catch (error: any) {
      console.error('Error generating roadmap:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to generate roadmap. Please try again.',
      });
    }
  });

  // Skills Gap Analyzer endpoint
  app.post('/api/analyze-skills-gap', async (req, res) => {
    try {
      const { profile, targetRole } = req.body;

      const prompt = `You are a technical hiring manager. Given this student's profile and their target role or opportunity, list the required skills categorized as Essential, Important, and Bonus. Calculate their current match percentage honestly. For each missing skill, name a free resource to learn it and estimate the time to close that gap given their stated hours per week. End with a clear verdict: apply now, apply after building X, or not yet ready — with reasoning.

Student Profile:
- Full Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department: ${profile?.department || 'Computer Science'} (${profile?.yearOfStudy || 'Undergraduate'})
- Stated Skills: ${profile?.skills ? profile.skills.join(', ') : 'None listed'}
- Stated Career Goal: ${profile?.careerGoal || 'Software Engineer / Global Opportunity'}
- Dedicated Hours per Week: ${profile?.hoursPerWeek || 10} hours/week
- Target Deadline: ${profile?.personalDeadline || 'Upcoming months'}
- CV Content: ${profile?.cvText ? profile.cvText.slice(0, 2000) : 'No CV text available'}

Target Role / Opportunity:
${targetRole || profile?.careerGoal || 'Software Engineer'}

REQUIREMENTS FOR JSON OUTPUT:
- "targetRoleOrOpportunity": Echo back the exact role or opportunity requested
- "overallMatchPercentage": Number between 0 and 100 calculated honestly based on student's current skills & CV vs required skills
- "verdict": EXACTLY one of "apply_now", "apply_after_building", "not_yet_ready"
- "verdictTitle": Concise human-readable title (e.g. "Apply Now", "Apply After Building Portfolio Project", "Not Yet Ready")
- "verdictReasoning": Clear, actionable explanation for the verdict and next steps
- "skills": Array of skill objects:
  - "skillName": Name of the skill (e.g. "TypeScript", "System Design", "Docker")
  - "category": EXACTLY one of "Essential", "Important", "Bonus"
  - "status": EXACTLY one of "Mastered", "Missing", "Partial"
  - "freeResource": Name and URL/platform of a high quality free resource to learn it (if missing/partial)
  - "estimatedTimeToClose": Estimated timeframe to master/close gap based on student's dedicated ${profile?.hoursPerWeek || 10} hours/week (e.g. "2 weeks", "3 days")`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetRoleOrOpportunity: { type: Type.STRING },
              overallMatchPercentage: { type: Type.NUMBER },
              verdict: { type: Type.STRING },
              verdictTitle: { type: Type.STRING },
              verdictReasoning: { type: Type.STRING },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skillName: { type: Type.STRING },
                    category: { type: Type.STRING },
                    status: { type: Type.STRING },
                    freeResource: { type: Type.STRING },
                    estimatedTimeToClose: { type: Type.STRING },
                  },
                  required: ['skillName', 'category', 'status'],
                },
              },
            },
            required: [
              'targetRoleOrOpportunity',
              'overallMatchPercentage',
              'verdict',
              'verdictTitle',
              'verdictReasoning',
              'skills',
            ],
          },
          temperature: 0.5,
        },
      });

      const analysisData = parseGeminiJson(response.text, {});
      res.json(analysisData);
    } catch (error: any) {
      console.error('Error analyzing skills gap:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to analyze skills gap. Please try again.',
      });
    }
  });

  // Job Readiness Coach endpoint
  app.post('/api/job-readiness', async (req, res) => {
    try {
      const { profile, jobDescription } = req.body;

      const prompt = `You are a career coach preparing this student for a specific job. Give a fit score percentage and explain it. List their genuine strengths for this specific role. List real gaps and whether each is a dealbreaker. Write the opening paragraph of a tailored cover letter referencing the actual company and role. List 5 interview questions likely for this role with guidance on how THIS student specifically should answer, based on their profile.

Student Profile:
- Full Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department: ${profile?.department || 'Computer Science'} (${profile?.yearOfStudy || 'Undergraduate'})
- Stated Skills: ${profile?.skills ? profile.skills.join(', ') : 'None listed'}
- Career Goal: ${profile?.careerGoal || 'Software Engineer / Global Opportunity'}
- Dedicated Hours per Week: ${profile?.hoursPerWeek || 10} hours/week
- Target Deadline: ${profile?.personalDeadline || 'Upcoming months'}
- CV Content: ${profile?.cvText ? profile.cvText.slice(0, 3000) : 'No CV text provided'}

Target Job Description provided by student:
"""
${jobDescription || 'Software Engineer Position'}
"""

REQUIREMENTS FOR JSON OUTPUT:
- "companyAndRole": Extract or state the Company Name & Role Title from the job description
- "fitScorePercentage": Number between 0 and 100 representing honest job fit
- "fitExplanation": 2-3 sentences explaining the fit score calculation based on their CV and skills
- "genuineStrengths": Array of 3-5 specific strengths
- "gaps": Array of gap objects (gapName, isDealbreaker, explanation)
- "coverLetterOpening": High-impact opening paragraph of a cover letter tailored specifically to this company and role
- "interviewQuestions": Array of EXACTLY 5 interview question objects (question, whyAsked, recommendedAnswerGuidance)`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              companyAndRole: { type: Type.STRING },
              fitScorePercentage: { type: Type.NUMBER },
              fitExplanation: { type: Type.STRING },
              genuineStrengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              gaps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gapName: { type: Type.STRING },
                    isDealbreaker: { type: Type.BOOLEAN },
                    explanation: { type: Type.STRING },
                  },
                  required: ['gapName', 'isDealbreaker', 'explanation'],
                },
              },
              coverLetterOpening: { type: Type.STRING },
              interviewQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    whyAsked: { type: Type.STRING },
                    recommendedAnswerGuidance: { type: Type.STRING },
                  },
                  required: ['question', 'whyAsked', 'recommendedAnswerGuidance'],
                },
              },
            },
            required: [
              'companyAndRole',
              'fitScorePercentage',
              'fitExplanation',
              'genuineStrengths',
              'gaps',
              'coverLetterOpening',
              'interviewQuestions',
            ],
          },
          temperature: 0.5,
        },
      });

      const coachData = parseGeminiJson(response.text, {});
      res.json(coachData);
    } catch (error: any) {
      console.error('Error running Job Readiness Coach:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to generate job readiness coaching. Please try again.',
      });
    }
  });

  // Personal Growth Advisor endpoint
  app.post('/api/personal-growth-advisor', async (req, res) => {
    try {
      const { profile } = req.body;

      const prompt = `You are a career development coach. Based on this student's profile, advise on: LinkedIn profile improvements specific to their field, GitHub contribution strategy, undergraduate research opportunities, and 5 underrated high-impact activities most students overlook. Then identify 3 things in their profile they are likely undervaluing, and explain what those signal to a recruiter.

Student Profile:
- Full Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'Pakistani University'}
- Department: ${profile?.department || 'Computer Science'} (${profile?.yearOfStudy || 'Undergraduate'})
- Stated Skills: ${profile?.skills ? profile.skills.join(', ') : 'None listed'}
- Career Goal: ${profile?.careerGoal || 'Software Engineer / Global Opportunity'}
- Hours per Week Available: ${profile?.hoursPerWeek || 10} hours/week
- Target Deadline: ${profile?.personalDeadline || 'Upcoming months'}
- CV Details: ${profile?.cvText ? profile.cvText.slice(0, 3000) : 'No CV text provided'}

REQUIREMENTS FOR JSON OUTPUT:
- "linkedInAdvice": Array of 4-5 specific LinkedIn optimization tips
- "githubStrategy": Array of 4-5 actionable GitHub contribution strategies
- "researchOpportunities": Array of 3-4 specific research angles
- "underratedActivities": Array of EXACTLY 5 objects (activity, whyImpactful)
- "undervaluedAssets": Array of EXACTLY 3 objects (asset, recruiterSignal)`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedInAdvice: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              githubStrategy: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              researchOpportunities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              underratedActivities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    activity: { type: Type.STRING },
                    whyImpactful: { type: Type.STRING },
                  },
                  required: ['activity', 'whyImpactful'],
                },
              },
              undervaluedAssets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    asset: { type: Type.STRING },
                    recruiterSignal: { type: Type.STRING },
                  },
                  required: ['asset', 'recruiterSignal'],
                },
              },
            },
            required: [
              'linkedInAdvice',
              'githubStrategy',
              'researchOpportunities',
              'underratedActivities',
              'undervaluedAssets',
            ],
          },
          temperature: 0.5,
        },
      });

      const adviceData = parseGeminiJson(response.text, {});
      res.json(adviceData);
    } catch (error: any) {
      console.error('Error in Personal Growth Advisor:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to generate personal growth advice. Please try again.',
      });
    }
  });

  // API 7: Verify Specific Program Lookup
  app.post('/api/verify-program', async (req, res) => {
    try {
      const { programQuery, profile } = req.body;

      const prompt = `Verify this program: '${programQuery}'. Confirm whether it exists, eligibility, deadline, and return URL.

Student Profile Context:
- Full Name: ${profile?.fullName || 'Student'}
- University: ${profile?.university || 'University'}
- Department: ${profile?.department || 'CS/Engineering'}

REQUIREMENTS FOR JSON RESPONSE:
- "exists": boolean
- "isOpen": boolean
- "name": Official title
- "organization": Host org
- "type": Category
- "eligibility": Requirements
- "deadline": Deadline
- "sourceURL": Verified URL
- "verificationDetails": Concise breakdown
- "priorityTier": "HIGH PRIORITY - APPLY NOW" | "WORTH BUILDING TOWARD" | "LONG SHOT - KEEP ON RADAR"
- "whyFit": 1-2 lines on why relevant`;

      const response = await callGemini({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              exists: { type: Type.BOOLEAN },
              isOpen: { type: Type.BOOLEAN },
              name: { type: Type.STRING },
              organization: { type: Type.STRING },
              type: { type: Type.STRING },
              eligibility: { type: Type.STRING },
              deadline: { type: Type.STRING },
              sourceURL: { type: Type.STRING },
              verificationDetails: { type: Type.STRING },
              priorityTier: { type: Type.STRING },
              whyFit: { type: Type.STRING },
            },
            required: [
              'exists',
              'isOpen',
              'name',
              'organization',
              'type',
              'eligibility',
              'deadline',
              'sourceURL',
              'verificationDetails',
              'priorityTier',
              'whyFit',
            ],
          },
          temperature: 0.3,
        },
      });

      const lookupResult = parseGeminiJson(response.text, {});
      res.json(lookupResult);
    } catch (error: any) {
      console.error('Error verifying program:', error?.message || error);
      res.status(500).json({
        error: error?.message || 'Failed to verify program lookup. Please try again.',
      });
    }
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'THE PROPELLER' });
  });

  // Vite middleware for dev or static serving for prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 THE PROPELLER Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
