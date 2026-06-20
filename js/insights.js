/**
 * EcoTrack — Personalized Insights Engine
 * 
 * Rule-based recommendation system that analyzes user patterns
 * and generates contextual, actionable tips. Includes "What If"
 * scenario calculations and weekly summaries.
 */

const Insights = (() => {
    'use strict';

    // ── Insight Types ───────────────────────────────────────────────

    const INSIGHT_TYPES = {
        HIGH_IMPACT: 'high_impact',
        SWAP: 'swap',
        STREAK: 'streak',
        TREND: 'trend',
        WHAT_IF: 'what_if',
        MILESTONE: 'milestone',
        GENERAL: 'general'
    };

    // ── Swap Suggestions ────────────────────────────────────────────
    // Maps high-emission activities to lower-emission alternatives

    const SWAPS = [
        {
            from: 'car_petrol',
            to: ['bus', 'train', 'bicycle'],
            message: 'Switching from driving to {to} for your commute could save {savings} CO₂ per trip'
        },
        {
            from: 'car_diesel',
            to: ['bus', 'train', 'bicycle'],
            message: 'Taking {to} instead of your diesel car saves {savings} CO₂ per km'
        },
        {
            from: 'meal_beef',
            to: ['meal_chicken', 'meal_vegetarian', 'meal_vegan'],
            message: 'Replacing beef with {to} saves {savings} CO₂ per meal'
        },
        {
            from: 'meal_lamb',
            to: ['meal_chicken', 'meal_vegetarian', 'meal_vegan'],
            message: 'Choosing {to} over lamb reduces emissions by {savings} per serving'
        },
        {
            from: 'milk_dairy',
            to: ['milk_plant'],
            message: 'Switching to plant-based milk saves {savings} CO₂ per liter'
        },
        {
            from: 'dryer',
            to: [],
            message: 'Line-drying instead of using the dryer saves 2.4 kg CO₂ per load'
        },
        {
            from: 'clothing_new',
            to: ['clothing_secondhand'],
            message: 'Buying second-hand instead of new saves {savings} CO₂ per item'
        },
        {
            from: 'taxi',
            to: ['bus', 'metro', 'bicycle'],
            message: 'Using {to} instead of a taxi saves {savings} CO₂ per km'
        }
    ];

    // ── "What If" Scenarios ─────────────────────────────────────────

    const WHAT_IF_SCENARIOS = [
        {
            id: 'bike_commute',
            title: 'Bike to Work',
            description: 'If you biked to work 3 days a week instead of driving',
            calculate: (entries) => {
                const carEntries = entries.filter(e => e.activityId === 'car_petrol' || e.activityId === 'car_diesel');
                if (carEntries.length === 0) return null;
                const avgQuantity = carEntries.reduce((s, e) => s + e.quantity, 0) / carEntries.length;
                const factor = CarbonData.ACTIVITIES[carEntries[0].activityId].factor;
                const weeklySavings = avgQuantity * factor * 3;
                const yearlySavings = weeklySavings * 52;
                return { weeklySavings: Math.round(weeklySavings * 10) / 10, yearlySavings: Math.round(yearlySavings) };
            },
            icon: '🚲'
        },
        {
            id: 'meatless_monday',
            title: 'Meatless Monday',
            description: 'If you went vegetarian one day per week',
            calculate: (entries) => {
                const meatEntries = entries.filter(e => 
                    ['meal_beef', 'meal_lamb', 'meal_pork', 'meal_chicken'].includes(e.activityId)
                );
                if (meatEntries.length === 0) return null;
                const avgMeatCO2 = meatEntries.reduce((s, e) => s + e.co2, 0) / meatEntries.length;
                const vegCO2 = CarbonData.ACTIVITIES.meal_vegetarian.factor;
                const savingsPerMeal = avgMeatCO2 - vegCO2;
                const yearlySavings = savingsPerMeal * 2 * 52; // ~2 meals per day
                return { weeklySavings: Math.round(savingsPerMeal * 2 * 10) / 10, yearlySavings: Math.round(yearlySavings) };
            },
            icon: '🥗'
        },
        {
            id: 'cold_wash',
            title: 'Cold Wash Laundry',
            description: 'If you washed all clothes at 30°C instead of 60°C',
            calculate: (entries) => {
                const washEntries = entries.filter(e => e.activityId === 'washing_machine');
                if (washEntries.length === 0) return null;
                const totalLoads = washEntries.reduce((s, e) => s + e.quantity, 0);
                const savingsPerLoad = 0.3; // ~0.3 kg CO₂ savings
                return { weeklySavings: Math.round(savingsPerLoad * 3 * 10) / 10, yearlySavings: Math.round(savingsPerLoad * totalLoads * 4) };
            },
            icon: '👕'
        },
        {
            id: 'shorter_showers',
            title: 'Shorter Showers',
            description: 'If you reduced shower time by 3 minutes daily',
            calculate: (entries) => {
                const showerEntries = entries.filter(e => e.activityId === 'hot_shower');
                if (showerEntries.length === 0) return null;
                const savingsPerDay = 0.11 * 3;
                return { weeklySavings: Math.round(savingsPerDay * 7 * 10) / 10, yearlySavings: Math.round(savingsPerDay * 365) };
            },
            icon: '🚿'
        },
        {
            id: 'public_transit',
            title: 'Public Transit',
            description: 'If you took the bus/train for half your car trips',
            calculate: (entries) => {
                const carEntries = entries.filter(e => 
                    ['car_petrol', 'car_diesel', 'car_hybrid'].includes(e.activityId)
                );
                if (carEntries.length === 0) return null;
                const totalCarCO2 = carEntries.reduce((s, e) => s + e.co2, 0);
                const busFactor = CarbonData.ACTIVITIES.bus.factor;
                const avgCarFactor = totalCarCO2 / carEntries.reduce((s, e) => s + e.quantity, 0);
                const savingsFraction = (avgCarFactor - busFactor) / avgCarFactor * 0.5;
                const weeklySavings = (totalCarCO2 / (entries.length > 0 ? Math.ceil(entries.length / 7) : 1)) * savingsFraction;
                return { weeklySavings: Math.round(weeklySavings * 10) / 10, yearlySavings: Math.round(weeklySavings * 52) };
            },
            icon: '🚌'
        }
    ];

    // ── Core Analysis ───────────────────────────────────────────────

    /**
     * Generate all insights for the user
     * @param {Array} entries - All logged entries
     * @returns {Array} Sorted insights by priority
     */
    function generateInsights(entries) {
        const insights = [];

        if (entries.length === 0) {
            insights.push({
                type: INSIGHT_TYPES.GENERAL,
                priority: 1,
                title: 'Welcome to EcoTrack! 🌱',
                message: 'Start logging your daily activities to receive personalized insights and discover ways to reduce your carbon footprint.',
                icon: '👋',
                actionable: true,
                action: 'Log your first activity →'
            });
            return insights;
        }

        // Analyze patterns
        const categoryBreakdown = CarbonData.calculateByCategory(entries);
        const totalCO2 = CarbonData.calculateTotal(entries);
        const yearlyEstimate = CarbonData.estimateYearly(entries);

        // 1. Identify highest-impact category
        const sortedCategories = Object.entries(categoryBreakdown)
            .filter(([_, val]) => val > 0)
            .sort((a, b) => b[1] - a[1]);

        if (sortedCategories.length > 0) {
            const [topCat, topVal] = sortedCategories[0];
            const percentage = Math.round((topVal / totalCO2) * 100);
            const catInfo = CarbonData.CATEGORIES[topCat];
            insights.push({
                type: INSIGHT_TYPES.HIGH_IMPACT,
                priority: 10,
                title: `${catInfo.icon} ${catInfo.name} is your biggest impact area`,
                message: `${percentage}% of your tracked emissions come from ${catInfo.name.toLowerCase()}. Focus here for the biggest reduction potential.`,
                icon: catInfo.icon,
                category: topCat
            });
        }

        // 2. Generate swap suggestions based on logged activities
        const activityCounts = {};
        entries.forEach(e => {
            activityCounts[e.activityId] = (activityCounts[e.activityId] || 0) + 1;
        });

        SWAPS.forEach(swap => {
            if (activityCounts[swap.from] && activityCounts[swap.from] >= 2) {
                swap.to.forEach(toActivity => {
                    const fromFactor = CarbonData.ACTIVITIES[swap.from]?.factor || 0;
                    const toFactor = CarbonData.ACTIVITIES[toActivity]?.factor || 0;
                    const savings = fromFactor - toFactor;
                    if (savings > 0) {
                        const toName = CarbonData.ACTIVITIES[toActivity]?.name || toActivity;
                        insights.push({
                            type: INSIGHT_TYPES.SWAP,
                            priority: 8,
                            title: `Try switching to ${toName}`,
                            message: swap.message
                                .replace('{to}', toName.toLowerCase())
                                .replace('{savings}', CarbonData.formatCO2(savings)),
                            icon: CarbonData.ACTIVITIES[toActivity]?.icon || '💡',
                            from: swap.from,
                            to: toActivity
                        });
                    }
                });
            }
        });

        // 3. Trend analysis
        const dailyData = CarbonData.getDailyBreakdown(entries, 14);
        const recentWeek = dailyData.slice(-7);
        const previousWeek = dailyData.slice(0, 7);
        const recentTotal = recentWeek.reduce((s, d) => s + d.total, 0);
        const previousTotal = previousWeek.reduce((s, d) => s + d.total, 0);

        if (previousTotal > 0 && recentTotal > 0) {
            const changePercent = Math.round(((recentTotal - previousTotal) / previousTotal) * 100);
            if (changePercent < -10) {
                insights.push({
                    type: INSIGHT_TYPES.TREND,
                    priority: 9,
                    title: '📉 Your emissions are declining!',
                    message: `Your carbon footprint dropped ${Math.abs(changePercent)}% compared to last week. Keep up the excellent work!`,
                    icon: '📉',
                    positive: true
                });
            } else if (changePercent > 15) {
                insights.push({
                    type: INSIGHT_TYPES.TREND,
                    priority: 9,
                    title: '📈 Emissions increased this week',
                    message: `Your footprint rose ${changePercent}% compared to last week. Check below for tips to bring it back down.`,
                    icon: '📈',
                    positive: false
                });
            }
        }

        // 4. Yearly estimate comparison
        if (yearlyEstimate > 0) {
            const globalAvg = CarbonData.AVERAGES.global.yearly;
            if (yearlyEstimate < globalAvg) {
                insights.push({
                    type: INSIGHT_TYPES.MILESTONE,
                    priority: 7,
                    title: '🌍 Below global average!',
                    message: `Your estimated yearly footprint (${CarbonData.formatCO2(yearlyEstimate)}) is below the global average of ${CarbonData.formatCO2(globalAvg)}. Amazing!`,
                    icon: '🏆',
                    positive: true
                });
            }

            const target = CarbonData.AVERAGES.target_2030.yearly;
            const ratio = yearlyEstimate / target;
            if (ratio <= 1.2) {
                insights.push({
                    type: INSIGHT_TYPES.MILESTONE,
                    priority: 6,
                    title: '🎯 Close to 2030 target!',
                    message: `You're within ${Math.round((ratio - 1) * 100)}% of the 2030 climate target of ${CarbonData.formatCO2(target)}/year.`,
                    icon: '🎯',
                    positive: true
                });
            }
        }

        // 5. What-If scenarios
        WHAT_IF_SCENARIOS.forEach(scenario => {
            const result = scenario.calculate(entries);
            if (result && result.yearlySavings > 10) {
                insights.push({
                    type: INSIGHT_TYPES.WHAT_IF,
                    priority: 5,
                    title: `${scenario.icon} What if: ${scenario.title}`,
                    message: `${scenario.description}, you could save ~${CarbonData.formatCO2(result.yearlySavings)} CO₂ per year (${CarbonData.formatCO2(result.weeklySavings)}/week).`,
                    icon: scenario.icon,
                    savings: result
                });
            }
        });

        // 6. Activity-specific tips
        Object.keys(activityCounts).forEach(actId => {
            const activity = CarbonData.ACTIVITIES[actId];
            if (activity && activity.tip && activityCounts[actId] >= 3) {
                insights.push({
                    type: INSIGHT_TYPES.GENERAL,
                    priority: 3,
                    title: `${activity.icon} Tip: ${activity.name}`,
                    message: activity.tip,
                    icon: activity.icon
                });
            }
        });

        // Sort by priority (highest first) and limit
        insights.sort((a, b) => b.priority - a.priority);
        return insights.slice(0, 12);
    }

    /**
     * Generate a weekly summary
     * @param {Array} entries
     * @returns {Object}
     */
    function generateWeeklySummary(entries) {
        const weekEntries = entries.filter(e => {
            const entryDate = new Date(e.date);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return entryDate >= weekAgo;
        });

        const total = CarbonData.calculateTotal(weekEntries);
        const breakdown = CarbonData.calculateByCategory(weekEntries);
        const topActivity = findTopActivity(weekEntries);
        const lowestDay = findLowestDay(entries, 7);

        // Find previous week for comparison
        const prevWeekEntries = entries.filter(e => {
            const entryDate = new Date(e.date);
            const twoWeeksAgo = new Date();
            twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return entryDate >= twoWeeksAgo && entryDate < weekAgo;
        });
        const prevTotal = CarbonData.calculateTotal(prevWeekEntries);
        const change = prevTotal > 0 ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;

        return {
            total: Math.round(total * 100) / 100,
            breakdown,
            topActivity,
            lowestDay,
            entryCount: weekEntries.length,
            change,
            improving: change !== null && change < 0
        };
    }

    function findTopActivity(entries) {
        const totals = {};
        entries.forEach(e => {
            totals[e.activityId] = (totals[e.activityId] || 0) + e.co2;
        });
        const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
        if (sorted.length === 0) return null;
        const activity = CarbonData.ACTIVITIES[sorted[0][0]];
        return activity ? { ...activity, totalCO2: sorted[0][1] } : null;
    }

    function findLowestDay(entries, days) {
        const daily = CarbonData.getDailyBreakdown(entries, days);
        const withData = daily.filter(d => d.total > 0);
        if (withData.length === 0) return null;
        withData.sort((a, b) => a.total - b.total);
        return withData[0];
    }

    /**
     * Get "What If" scenario results
     * @param {Array} entries
     * @returns {Array}
     */
    function getWhatIfScenarios(entries) {
        return WHAT_IF_SCENARIOS
            .map(scenario => {
                const result = scenario.calculate(entries);
                return result ? { ...scenario, result } : null;
            })
            .filter(Boolean);
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        generateInsights,
        generateWeeklySummary,
        getWhatIfScenarios,
        INSIGHT_TYPES
    };
})();
