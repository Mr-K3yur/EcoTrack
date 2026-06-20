/**
 * EcoTrack — Achievements & Gamification System
 * 
 * Badge system, level progression, streak tracking,
 * points computation, and achievement notification triggers.
 */

const Achievements = (() => {
    'use strict';

    // ── Levels ──────────────────────────────────────────────────────

    const LEVELS = [
        { level: 1, name: 'Seedling', icon: '🌱', pointsRequired: 0, color: '#86EFAC' },
        { level: 2, name: 'Sprout', icon: '🌿', pointsRequired: 100, color: '#4ADE80' },
        { level: 3, name: 'Sapling', icon: '🌳', pointsRequired: 300, color: '#22C55E' },
        { level: 4, name: 'Tree', icon: '🌲', pointsRequired: 600, color: '#16A34A' },
        { level: 5, name: 'Grove', icon: '🏞️', pointsRequired: 1000, color: '#15803D' },
        { level: 6, name: 'Forest', icon: '🌲🌳🌲', pointsRequired: 1500, color: '#166534' },
        { level: 7, name: 'Rainforest', icon: '🌴', pointsRequired: 2500, color: '#14532D' },
        { level: 8, name: 'Earth Guardian', icon: '🌍', pointsRequired: 4000, color: '#10B981' }
    ];

    // ── Badges / Achievements ───────────────────────────────────────

    const BADGES = [
        // Getting Started
        {
            id: 'first_log',
            name: 'First Step',
            description: 'Log your first activity',
            icon: '👣',
            category: 'starter',
            points: 10,
            check: (entries) => entries.length >= 1
        },
        {
            id: 'ten_logs',
            name: 'Getting Started',
            description: 'Log 10 activities',
            icon: '📝',
            category: 'starter',
            points: 25,
            check: (entries) => entries.length >= 10
        },
        {
            id: 'fifty_logs',
            name: 'Dedicated Tracker',
            description: 'Log 50 activities',
            icon: '📊',
            category: 'starter',
            points: 50,
            check: (entries) => entries.length >= 50
        },
        {
            id: 'hundred_logs',
            name: 'Data Champion',
            description: 'Log 100 activities',
            icon: '🏅',
            category: 'starter',
            points: 100,
            check: (entries) => entries.length >= 100
        },

        // Streaks
        {
            id: 'streak_3',
            name: '3-Day Streak',
            description: 'Log activities 3 days in a row',
            icon: '🔥',
            category: 'streak',
            points: 20,
            check: (_, achievements) => achievements.streakDays >= 3
        },
        {
            id: 'streak_7',
            name: 'Week Warrior',
            description: 'Log activities 7 days in a row',
            icon: '⚡',
            category: 'streak',
            points: 50,
            check: (_, achievements) => achievements.streakDays >= 7
        },
        {
            id: 'streak_14',
            name: 'Fortnight Force',
            description: 'Log activities 14 days in a row',
            icon: '💪',
            category: 'streak',
            points: 100,
            check: (_, achievements) => achievements.streakDays >= 14
        },
        {
            id: 'streak_30',
            name: 'Monthly Master',
            description: 'Log activities 30 days in a row',
            icon: '👑',
            category: 'streak',
            points: 200,
            check: (_, achievements) => achievements.streakDays >= 30
        },

        // Category Coverage
        {
            id: 'all_categories',
            name: 'All-Rounder',
            description: 'Log activities in all 5 categories',
            icon: '🎯',
            category: 'explorer',
            points: 30,
            check: (entries) => {
                const cats = new Set(entries.map(e => CarbonData.ACTIVITIES[e.activityId]?.category).filter(Boolean));
                return cats.size >= 5;
            }
        },
        {
            id: 'ten_different',
            name: 'Explorer',
            description: 'Log 10 different types of activities',
            icon: '🧭',
            category: 'explorer',
            points: 40,
            check: (entries) => {
                const types = new Set(entries.map(e => e.activityId));
                return types.size >= 10;
            }
        },

        // Eco Actions
        {
            id: 'green_transport',
            name: 'Green Commuter',
            description: 'Log walking, cycling, or public transit 10 times',
            icon: '🚲',
            category: 'eco',
            points: 40,
            check: (entries) => {
                const greenIds = ['bicycle', 'walking', 'bus', 'train', 'metro'];
                return entries.filter(e => greenIds.includes(e.activityId)).length >= 10;
            }
        },
        {
            id: 'plant_meals',
            name: 'Plant Pioneer',
            description: 'Log 20 vegetarian or vegan meals',
            icon: '🌱',
            category: 'eco',
            points: 50,
            check: (entries) => {
                return entries.filter(e => ['meal_vegetarian', 'meal_vegan'].includes(e.activityId)).length >= 20;
            }
        },
        {
            id: 'recycler',
            name: 'Recycling Hero',
            description: 'Log recycling or composting 15 times',
            icon: '♻️',
            category: 'eco',
            points: 40,
            check: (entries) => {
                return entries.filter(e => ['recycling', 'composting'].includes(e.activityId)).length >= 15;
            }
        },
        {
            id: 'secondhand',
            name: 'Thrift Champion',
            description: 'Log 5 second-hand purchases',
            icon: '🏷️',
            category: 'eco',
            points: 30,
            check: (entries) => {
                return entries.filter(e => e.activityId === 'clothing_secondhand').length >= 5;
            }
        },

        // Milestones
        {
            id: 'below_global',
            name: 'Below Global Average',
            description: 'Estimated yearly emissions below global average',
            icon: '🌍',
            category: 'milestone',
            points: 75,
            check: (entries) => {
                const yearly = CarbonData.estimateYearly(entries);
                return yearly > 0 && yearly < CarbonData.AVERAGES.global.yearly;
            }
        },
        {
            id: 'carbon_saver_100',
            name: 'Carbon Saver',
            description: 'Your negative-emission activities offset 100+ kg CO₂',
            icon: '💚',
            category: 'milestone',
            points: 60,
            check: (entries) => {
                const negativeTotal = entries
                    .filter(e => e.co2 < 0)
                    .reduce((sum, e) => sum + Math.abs(e.co2), 0);
                return negativeTotal >= 100;
            }
        },
        {
            id: 'goal_achieved',
            name: 'Goal Crusher',
            description: 'Achieve a reduction goal',
            icon: '🎉',
            category: 'milestone',
            points: 50,
            // This is checked manually when a goal is met
            check: () => false
        }
    ];

    // ── Core Logic ──────────────────────────────────────────────────

    /**
     * Calculate points from entries and achievements
     * @param {Array} entries
     * @param {Object} achievementData
     * @returns {number}
     */
    function calculatePoints(entries, achievementData) {
        let points = 0;

        // Points from logging (1 point per entry, max 5/day)
        const dailyCounts = {};
        entries.forEach(e => {
            dailyCounts[e.date] = (dailyCounts[e.date] || 0) + 1;
        });
        Object.values(dailyCounts).forEach(count => {
            points += Math.min(count, 5);
        });

        // Points from unlocked badges
        achievementData.unlocked.forEach(badgeId => {
            const badge = BADGES.find(b => b.id === badgeId);
            if (badge) points += badge.points;
        });

        // Streak bonus
        points += achievementData.streakDays * 2;

        return points;
    }

    /**
     * Determine user level based on points
     * @param {number} points
     * @returns {Object} current level info + progress to next
     */
    function getLevel(points) {
        let current = LEVELS[0];
        let next = LEVELS[1];

        for (let i = LEVELS.length - 1; i >= 0; i--) {
            if (points >= LEVELS[i].pointsRequired) {
                current = LEVELS[i];
                next = LEVELS[i + 1] || null;
                break;
            }
        }

        const progress = next
            ? ((points - current.pointsRequired) / (next.pointsRequired - current.pointsRequired)) * 100
            : 100;

        return {
            ...current,
            points,
            next,
            progress: Math.min(Math.round(progress), 100),
            pointsToNext: next ? next.pointsRequired - points : 0
        };
    }

    /**
     * Update streak based on today's logging
     * @param {Object} achievementData
     * @returns {Object} updated achievement data
     */
    function updateStreak(achievementData) {
        const today = new Date().toISOString().split('T')[0];
        const lastLog = achievementData.lastLogDate;

        if (lastLog === today) {
            // Already logged today, no change
            return achievementData;
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (lastLog === yesterdayStr) {
            // Consecutive day!
            achievementData.streakDays += 1;
        } else if (lastLog !== today) {
            // Streak broken
            achievementData.streakDays = 1;
        }

        achievementData.lastLogDate = today;
        return achievementData;
    }

    /**
     * Check all badges and return newly unlocked ones
     * @param {Array} entries
     * @param {Object} achievementData
     * @returns {Array} newly unlocked badge objects
     */
    function checkBadges(entries, achievementData) {
        const newlyUnlocked = [];

        BADGES.forEach(badge => {
            if (!achievementData.unlocked.includes(badge.id)) {
                if (badge.check(entries, achievementData)) {
                    newlyUnlocked.push(badge);
                }
            }
        });

        return newlyUnlocked;
    }

    /**
     * Process a new log entry — update streak, check badges, calculate points
     * @param {Array} entries
     * @returns {Object} { newBadges, level, points, streak }
     */
    function processNewEntry(entries) {
        let achievementData = Storage.getAchievements();

        // Update streak
        achievementData = updateStreak(achievementData);

        // Check badges
        const newBadges = checkBadges(entries, achievementData);
        newBadges.forEach(badge => {
            achievementData.unlocked.push(badge.id);
        });

        // Calculate points
        const points = calculatePoints(entries, achievementData);
        achievementData.points = points;

        // Calculate level
        const level = getLevel(points);
        achievementData.level = level.level;

        // Save
        Storage.updateAchievements(achievementData);

        return {
            newBadges,
            level,
            points,
            streak: achievementData.streakDays
        };
    }

    /**
     * Get full achievement status
     * @param {Array} entries
     * @returns {Object}
     */
    function getStatus(entries) {
        const achievementData = Storage.getAchievements();
        const points = calculatePoints(entries, achievementData);
        const level = getLevel(points);

        const badgeStatus = BADGES.map(badge => ({
            ...badge,
            unlocked: achievementData.unlocked.includes(badge.id)
        }));

        const unlockedCount = badgeStatus.filter(b => b.unlocked).length;
        const totalBadges = BADGES.length;

        return {
            level,
            points,
            streak: achievementData.streakDays,
            badges: badgeStatus,
            unlockedCount,
            totalBadges,
            completionPercent: Math.round((unlockedCount / totalBadges) * 100)
        };
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        LEVELS,
        BADGES,
        calculatePoints,
        getLevel,
        updateStreak,
        checkBadges,
        processNewEntry,
        getStatus
    };
})();
