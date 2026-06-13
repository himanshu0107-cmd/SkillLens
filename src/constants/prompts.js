export const PROMPTS = {
  resumeAnalyzer: (resumeText, userGoal) => `
You are an expert career coach specializing in tech industry hiring. 
Review this resume for a CSE student targeting ${userGoal} roles.

Resume Content:
${resumeText}

Provide a comprehensive analysis and respond ONLY with valid JSON in this exact format:
{
  "score": <number between 0-100>,
  "strengths": [
    "<strength 1>",
    "<strength 2>",
    "<strength 3>"
  ],
  "improvements": [
    "<improvement 1>",
    "<improvement 2>",
    "<improvement 3>"
  ],
  "missingKeywords": [
    "<keyword 1>",
    "<keyword 2>",
    "<keyword 3>",
    "<keyword 4>",
    "<keyword 5>"
  ],
  "summary": "<2-3 sentence overall summary of the resume>"
}
Respond with ONLY the JSON object, no markdown, no extra text.
`.trim(),

  skillGap: (userSkills, userGoal) => `
You are a senior software engineering mentor at a top tech company.
A CSE student knows these skills: ${userSkills.join(', ')}.
Their career goal is: ${userGoal}.

Identify exactly 6 critical skills they are missing to become job-ready for ${userGoal} roles.
Respond ONLY with valid JSON in this exact format:
{
  "missingSkills": [
    {
      "skill": "<Skill Name>",
      "why": "<2-sentence explanation of why this skill is critical for ${userGoal}>",
      "resource": "<actual URL to a free learning resource (Coursera, YouTube, freeCodeCamp, docs)>",
      "resourceName": "<name of the resource>",
      "priority": <1-3 where 1 is highest priority>
    }
  ]
}
Respond with ONLY the JSON object, no markdown, no extra text.
`.trim(),

  learningPath: (userSkills, userGoal) => `
You are a senior tech career coach creating a structured learning roadmap.
Student's current skills: ${userSkills.join(', ')}.
Career goal: ${userGoal}.

Create a 12-week structured learning roadmap tailored to bridge their skill gap for ${userGoal}.
Respond ONLY with valid JSON in this exact format:
{
  "roadmap": [
    {
      "week": <week number 1-12>,
      "topic": "<Topic Name>",
      "description": "<1-sentence description of what will be learned>",
      "tasks": ["<task 1>", "<task 2>", "<task 3>"],
      "resource": "<actual URL to best free resource>",
      "resourceName": "<name of resource>",
      "estimatedHours": <number of hours>
    }
  ]
}
Respond with ONLY the JSON object, no markdown, no extra text.
`.trim(),

  dailyTip: (userGoal, userSkills) => `
You are a career coach. Give one short, actionable daily career tip for a CSE student targeting ${userGoal} roles who knows ${userSkills.slice(0, 3).join(', ')}.
Respond ONLY with valid JSON:
{
  "tip": "<one actionable tip in 1-2 sentences>",
  "category": "<one of: Networking, Resume, Technical, Interview, Projects, Productivity>"
}
Respond with ONLY the JSON object, no markdown, no extra text.
`.trim(),
};

export const SKILL_OPTIONS = [
  'Python', 'Java', 'C++', 'JavaScript', 'TypeScript',
  'React', 'React Native', 'Node.js', 'Express.js', 'Django',
  'SQL', 'MongoDB', 'PostgreSQL', 'Firebase', 'Redis',
  'DSA', 'System Design', 'Git', 'Docker', 'Kubernetes',
  'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'TensorFlow',
  'AWS', 'GCP', 'Azure', 'Linux', 'REST APIs',
  'HTML/CSS', 'Next.js', 'Flutter', 'Spring Boot', 'GraphQL',
];

export const CAREER_GOALS = [
  { label: 'Software Development Engineer', value: 'SDE' },
  { label: 'Data Scientist', value: 'Data Scientist' },
  { label: 'ML Engineer', value: 'ML Engineer' },
  { label: 'Full Stack Developer', value: 'Full Stack Developer' },
  { label: 'DevOps Engineer', value: 'DevOps Engineer' },
  { label: 'Frontend Developer', value: 'Frontend Developer' },
  { label: 'Backend Developer', value: 'Backend Developer' },
  { label: 'Android Developer', value: 'Android Developer' },
];

export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Alumni'];

export const BRANCH_OPTIONS = [
  'Computer Science', 'Information Technology', 'Electronics & CS',
  'Software Engineering', 'Cybersecurity', 'Data Science', 'AI & ML', 'Other',
];
