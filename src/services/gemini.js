const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

// 🔴 FIX: Validate API key at module load time so the error is clear and immediate
if (!GEMINI_API_KEY) {
  console.error(
    '[SkillLens] EXPO_PUBLIC_GEMINI_API_KEY is not set. ' +
    'Copy .env.example to .env and fill in your key.'
  );
}

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

const NETWORK_TIMEOUT_MS = 30000; // 30 seconds

/**
 * Core Gemini REST call.
 * 🔴 FIX: Network timeout via AbortController (30 s).
 * @param {string} prompt
 * @returns {Promise<string>} raw text from Gemini
 */
const callGemini = async (prompt) => {
  if (!GEMINI_API_KEY) {
    throw new Error(
      'Gemini API key is missing. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file.'
    );
  }

  // 🔴 FIX: Abort after NETWORK_TIMEOUT_MS to prevent indefinite hangs
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(GEMINI_URL, {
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
      signal: controller.signal,
    });
  } catch (fetchError) {
    if (fetchError.name === 'AbortError') {
      throw new Error('Request timed out. Please check your internet connection and try again.');
    }
    throw new Error(`Network error: ${fetchError.message}`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Gemini API error ${response.status}: ${errBody}`);
  }

  // 🔴 FIX: Parse JSON safely and throw a descriptive error on malformed responses
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received a malformed response from Gemini API. Please try again.');
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('No content returned from Gemini API. The model may have filtered the response.');
  }

  return text;
};

/**
 * Parse JSON from Gemini response, stripping markdown fences if present.
 * 🔴 FIX: Throws a descriptive error instead of crashing on malformed JSON.
 */
const parseJSON = (text) => {
  const cleaned = text
    .replace(/```json\n?/gi, '')
    .replace(/```\n?/g, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error(
      'The AI returned an unexpected format. Please try again. ' +
      `(Raw preview: ${cleaned.slice(0, 80)}...)`
    );
  }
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

    // 🟠 FIX: Validate that the response has the expected structure
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.score !== 'number' ||
      !Array.isArray(parsed.strengths) ||
      !Array.isArray(parsed.improvements)
    ) {
      throw new Error(
        'Received an incomplete analysis from Gemini. Please try again.'
      );
    }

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

    // 🟡 FIX: Validate response structure
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !Array.isArray(parsed.missingSkills)
    ) {
      throw new Error('Received an unexpected skill gap response. Please try again.');
    }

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

    // 🟡 FIX: Validate response structure
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !Array.isArray(parsed.roadmap)
    ) {
      throw new Error('Received an unexpected learning path response. Please try again.');
    }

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

    // 🟡 FIX: Validate response has expected tip structure
    if (typeof parsed !== 'object' || parsed === null || typeof parsed.tip !== 'string') {
      throw new Error('Tip format unexpected');
    }

    return { success: true, data: parsed };
  } catch (error) {
    console.error('getDailyTip error:', error);
    return {
      success: false,
      error: 'Could not load daily tip.',
      // 🟢 FIX: No longer uses misleading hardcoded tip — returns null so UI can show retry
      data: null,
    };
  }
};
