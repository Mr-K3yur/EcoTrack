/**
 * EcoTrack — Gemini AI Integration
 * 
 * Provides AI-powered personalized carbon footprint insights using
 * the Google Gemini API. Includes rate limiting, error handling,
 * response sanitization, and graceful fallbacks.
 * 
 * NOTE: The API key is embedded client-side for demo/hackathon purposes.
 * In production, this should be proxied through a backend server.
 */

const GeminiAI = (() => {
    'use strict';

    // ── Configuration ───────────────────────────────────────────────
    // WARNING: Client-side API key. In production, proxy this through a backend.
    // To run locally, replace 'YOUR_GEMINI_API_KEY' with your actual key or set it in localStorage.
    const API_KEY = localStorage.getItem('ecotrack_gemini_key') || 'YOUR_GEMINI_API_KEY';
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;
    const MAX_REQUESTS_PER_MINUTE = 5;
    const REQUEST_TIMEOUT_MS = 15000;

    // ── Rate Limiting ───────────────────────────────────────────────
    const _requestTimestamps = [];

    function _canMakeRequest() {
        const now = Date.now();
        // Remove timestamps older than 1 minute
        while (_requestTimestamps.length > 0 && now - _requestTimestamps[0] > 60000) {
            _requestTimestamps.shift();
        }
        return _requestTimestamps.length < MAX_REQUESTS_PER_MINUTE;
    }

    function _recordRequest() {
        _requestTimestamps.push(Date.now());
    }

    // ── API Communication ───────────────────────────────────────────

    /**
     * Send a prompt to Gemini API and return the text response.
     * @param {string} prompt - The text prompt
     * @returns {Promise<string>} The AI response text
     */
    async function _callGemini(prompt) {
        if (!_canMakeRequest()) {
            throw new Error('Rate limit reached. Please wait a moment before asking again.');
        }

        _recordRequest();

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 800
                    },
                    safetySettings: [
                        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
                    ]
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error?.message || `API error: ${response.status}`);
            }

            const data = await response.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) {
                throw new Error('No response generated. The AI may have filtered the content.');
            }
            return text.trim();
        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError') {
                throw new Error('Request timed out. Please try again.');
            }
            throw err;
        }
    }

    // ── Context Builder ─────────────────────────────────────────────

    /**
     * Build a summary of user's carbon data for AI context.
     * Keeps data minimal to protect privacy and reduce token usage.
     * @returns {string}
     */
    function _buildUserContext() {
        const stats = Storage.getStats();
        const entries = Storage.getEntries();
        const profile = Storage.getProfile();
        const achievements = Storage.getAchievements();

        // Category breakdown
        const catSummary = Object.entries(stats.categoryBreakdown)
            .filter(([_, val]) => val > 0)
            .map(([cat, val]) => `${CarbonData.CATEGORIES[cat]?.name || cat}: ${val.toFixed(1)} kg`)
            .join(', ');

        // Top activities
        const activityCounts = {};
        entries.forEach(e => {
            if (!activityCounts[e.activityId]) activityCounts[e.activityId] = { count: 0, totalCO2: 0 };
            activityCounts[e.activityId].count++;
            activityCounts[e.activityId].totalCO2 += e.co2;
        });

        const topActivities = Object.entries(activityCounts)
            .sort((a, b) => b[1].totalCO2 - a[1].totalCO2)
            .slice(0, 5)
            .map(([id, data]) => {
                const act = CarbonData.ACTIVITIES[id];
                return act ? `${act.name} (${data.count} times, ${data.totalCO2.toFixed(1)} kg CO₂)` : null;
            })
            .filter(Boolean)
            .join('; ');

        // Recent trends
        const weeklyData = CarbonData.getWeeklyBreakdown(entries, 4);
        const weeklyTrend = weeklyData.map(w => `${w.label}: ${w.total.toFixed(1)}kg`).join(', ');

        return `
User Carbon Footprint Summary:
- Country/Region: ${profile.country || 'global'}
- Total entries logged: ${stats.totalEntries}
- Today's emissions: ${stats.todayTotal.toFixed(1)} kg CO₂
- This week: ${stats.weekTotal.toFixed(1)} kg CO₂
- This month: ${stats.monthTotal.toFixed(1)} kg CO₂
- Yearly estimate: ${stats.yearlyEstimate} kg CO₂ (global avg: ${CarbonData.AVERAGES.global.yearly} kg)
- Category breakdown: ${catSummary || 'No data yet'}
- Top activities: ${topActivities || 'None logged yet'}
- Weekly trend (last 4 weeks): ${weeklyTrend}
- Streak: ${achievements.streakDays} days
- Level: ${achievements.level}
        `.trim();
    }

    // ── Public Methods ──────────────────────────────────────────────

    /**
     * Get AI-powered personalized advice based on user's carbon data.
     * @returns {Promise<string>}
     */
    async function getPersonalizedAdvice() {
        const context = _buildUserContext();
        const prompt = `You are EcoTrack AI Coach — a friendly, knowledgeable sustainability advisor embedded in a carbon footprint tracking app. Based on the user's data below, provide 3-4 specific, actionable, and encouraging tips to reduce their carbon footprint. Focus on their highest-impact areas. Use emoji to keep it engaging. Keep each tip to 1-2 sentences. Format as a numbered list.

${context}

Remember: Be specific based on their actual data patterns, not generic advice. If they have little data, encourage them to log more activities. If they're doing well, celebrate their progress.`;

        return _callGemini(prompt);
    }

    /**
     * Answer a user's free-form question about carbon footprint.
     * @param {string} question - User's question
     * @returns {Promise<string>}
     */
    async function askQuestion(question) {
        if (!question || typeof question !== 'string' || question.trim().length === 0) {
            throw new Error('Please enter a question.');
        }
        if (question.length > 500) {
            throw new Error('Question is too long. Please keep it under 500 characters.');
        }

        const context = _buildUserContext();
        const sanitizedQuestion = question.replace(/[<>"'&]/g, '');

        const prompt = `You are EcoTrack AI Coach — a friendly sustainability advisor in a carbon footprint tracker app. The user asked a question about their carbon footprint or sustainability.

User's data context:
${context}

User's question: "${sanitizedQuestion}"

Answer their question helpfully and specifically based on their data when relevant. Keep the response concise (3-5 sentences max). Use emoji sparingly for friendliness. If the question is unrelated to carbon footprint/sustainability, politely redirect them to ask about environmental topics.`;

        return _callGemini(prompt);
    }

    /**
     * Generate an AI-powered weekly summary insight.
     * @returns {Promise<string>}
     */
    async function getWeeklySummaryInsight() {
        const context = _buildUserContext();
        const prompt = `You are EcoTrack AI Coach. Based on this user's carbon tracking data, write a brief, encouraging 2-3 sentence weekly summary insight. Mention one specific achievement or area of improvement. Be warm and motivating.

${context}

Keep it concise and personal. Use 1-2 emoji.`;

        return _callGemini(prompt);
    }

    /**
     * Check if the AI service is available (not rate limited).
     * @returns {boolean}
     */
    function isAvailable() {
        return _canMakeRequest();
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        getPersonalizedAdvice,
        askQuestion,
        getWeeklySummaryInsight,
        isAvailable
    };
})();
