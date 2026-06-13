const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Core Gemini REST call.
 * @param {string} prompt
 * @returns {Promise<string>} raw text from Gemini
 */
const callGemini = async (prompt) => {
  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errBody}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('No content returned from Gemini API');
  }

  return text;
};

/**
 * Parse JSON from Gemini response, stripping markdown fences if present.
 */
const parseJSON = (text) => {
  // Remove markdown code blocks if present
  const cleaned = text
    .replace(/```json\n?/gi, '')
    .replace(/```\n?/g, '')
    .trim();
  return JSON.parse(cleaned);
};

// ─── RESUME ANALYZER ─────────────────────────────────────
export const analyzeResume = async (resumeText, userGoal) => {
  try {
    if (!resumeText || resumeText.trim().length < 50) {
      throw new Error('Please paste a more complete resume (at least 50 characters).');
    }

    const { PROMPTS } = require('../constants/prompts');
    const prompt = PROMPTS.resumeAnalyzer(resumeText, userGoal);
    const rawText = await callGemini(prompt);
    const parsed = parseJSON(rawText);

    return { success: true, data: parsed };
  } catch (error) {
    console.error('analyzeResume error:', error);
    return {
      success: false,
      error: error.message || 'Failed to analyze resume. Please try again.',
    };
  }
};

// ─── SKILL GAP ───────────────────────────────────────────
export const getSkillGap = async (userSkills, userGoal) => {
  try {
    if (!userSkills || userSkills.length === 0) {
      throw new Error('Please add your skills in profile first.');
    }

    const { PROMPTS } = require('../constants/prompts');
    const prompt = PROMPTS.skillGap(userSkills, userGoal);
    const rawText = await callGemini(prompt);
    const parsed = parseJSON(rawText);

    return { success: true, data: parsed };
  } catch (error) {
    console.error('getSkillGap error:', error);
    return {
      success: false,
      error: error.message || 'Failed to get skill gap analysis. Please try again.',
    };
  }
};

// ─── LEARNING PATH ────────────────────────────────────────
export const getLearningPath = async (userSkills, userGoal) => {
  try {
    const { PROMPTS } = require('../constants/prompts');
    const prompt = PROMPTS.learningPath(userSkills, userGoal);
    const rawText = await callGemini(prompt);
    const parsed = parseJSON(rawText);

    return { success: true, data: parsed };
  } catch (error) {
    console.error('getLearningPath error:', error);
    return {
      success: false,
      error: error.message || 'Failed to generate learning path. Please try again.',
    };
  }
};

// ─── DAILY TIP ────────────────────────────────────────────
export const getDailyTip = async (userGoal, userSkills) => {
  try {
    const { PROMPTS } = require('../constants/prompts');
    const prompt = PROMPTS.dailyTip(userGoal, userSkills);
    const rawText = await callGemini(prompt);
    const parsed = parseJSON(rawText);

    return { success: true, data: parsed };
  } catch (error) {
    console.error('getDailyTip error:', error);
    return {
      success: false,
      error: 'Could not load daily tip.',
      data: {
        tip: 'Practice one LeetCode problem daily to sharpen your problem-solving skills.',
        category: 'Technical',
      },
    };
  }
};
