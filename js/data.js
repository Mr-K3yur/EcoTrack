/**
 * EcoTrack — Carbon Emission Data & Calculation Engine
 * 
 * Contains emission factors for ~50 common activities across 5 categories,
 * calculation utilities, and reference data for comparisons.
 * 
 * Sources: EPA, DEFRA, IEA, Our World in Data (simplified for app use)
 */

const CarbonData = (() => {
    'use strict';

    // ── Categories ──────────────────────────────────────────────────
    const CATEGORIES = {
        transport: {
            id: 'transport',
            name: 'Transport',
            icon: '🚗',
            color: '#6366F1',
            description: 'Commuting, travel, and transportation'
        },
        food: {
            id: 'food',
            name: 'Food',
            icon: '🍽️',
            color: '#F59E0B',
            description: 'Diet, meals, and food choices'
        },
        energy: {
            id: 'energy',
            name: 'Energy',
            icon: '⚡',
            color: '#10B981',
            description: 'Home electricity, heating, and cooling'
        },
        shopping: {
            id: 'shopping',
            name: 'Shopping',
            icon: '🛍️',
            color: '#EC4899',
            description: 'Clothing, electronics, and purchases'
        },
        waste: {
            id: 'waste',
            name: 'Waste',
            icon: '♻️',
            color: '#8B5CF6',
            description: 'Waste generation and recycling habits'
        }
    };

    // ── Emission Factors (kg CO₂e per unit) ─────────────────────────
    // Each activity has: name, category, unit, factor (kg CO₂e), tips
    const ACTIVITIES = {
        // ── Transport ──
        car_petrol: {
            id: 'car_petrol',
            name: 'Drive (Petrol Car)',
            category: 'transport',
            unit: 'km',
            factor: 0.21,
            icon: '🚗',
            tip: 'Consider carpooling to cut emissions by up to 75%'
        },
        car_diesel: {
            id: 'car_diesel',
            name: 'Drive (Diesel Car)',
            category: 'transport',
            unit: 'km',
            factor: 0.171,
            icon: '🚙',
            tip: 'Maintain proper tire pressure for 3% better fuel efficiency'
        },
        car_electric: {
            id: 'car_electric',
            name: 'Drive (Electric Car)',
            category: 'transport',
            unit: 'km',
            factor: 0.053,
            icon: '⚡',
            tip: 'Charge during off-peak hours for cleaner grid energy'
        },
        car_hybrid: {
            id: 'car_hybrid',
            name: 'Drive (Hybrid Car)',
            category: 'transport',
            unit: 'km',
            factor: 0.12,
            icon: '🔋',
            tip: 'Use electric mode for short city trips'
        },
        bus: {
            id: 'bus',
            name: 'Bus Ride',
            category: 'transport',
            unit: 'km',
            factor: 0.089,
            icon: '🚌',
            tip: 'Public transport produces 45% less CO₂ per passenger-km than cars'
        },
        train: {
            id: 'train',
            name: 'Train Journey',
            category: 'transport',
            unit: 'km',
            factor: 0.041,
            icon: '🚆',
            tip: 'Trains are one of the lowest-emission transport options'
        },
        metro: {
            id: 'metro',
            name: 'Metro / Subway',
            category: 'transport',
            unit: 'km',
            factor: 0.033,
            icon: '🚇',
            tip: 'Metro systems are among the most efficient urban transit'
        },
        flight_short: {
            id: 'flight_short',
            name: 'Flight (Short-haul < 1500km)',
            category: 'transport',
            unit: 'km',
            factor: 0.255,
            icon: '✈️',
            tip: 'One short flight equals ~2 weeks of driving. Consider trains for short routes'
        },
        flight_long: {
            id: 'flight_long',
            name: 'Flight (Long-haul > 1500km)',
            category: 'transport',
            unit: 'km',
            factor: 0.195,
            icon: '🛫',
            tip: 'Economy class has 3x lower emissions per passenger than business class'
        },
        motorcycle: {
            id: 'motorcycle',
            name: 'Motorcycle',
            category: 'transport',
            unit: 'km',
            factor: 0.113,
            icon: '🏍️',
            tip: 'Motorcycles are more efficient than cars but less than public transit'
        },
        bicycle: {
            id: 'bicycle',
            name: 'Bicycle',
            category: 'transport',
            unit: 'km',
            factor: 0.0,
            icon: '🚲',
            tip: 'Zero emissions and great exercise! The gold standard of green transport'
        },
        walking: {
            id: 'walking',
            name: 'Walking',
            category: 'transport',
            unit: 'km',
            factor: 0.0,
            icon: '🚶',
            tip: 'The most natural zero-emission transport. Every step counts!'
        },
        taxi: {
            id: 'taxi',
            name: 'Taxi / Rideshare',
            category: 'transport',
            unit: 'km',
            factor: 0.31,
            icon: '🚕',
            tip: 'Share rides when possible — solo taxi trips have high per-person emissions'
        },

        // ── Food ──
        meal_beef: {
            id: 'meal_beef',
            name: 'Beef Meal',
            category: 'food',
            unit: 'serving',
            factor: 6.61,
            icon: '🥩',
            tip: 'Beef has the highest carbon footprint of any common food'
        },
        meal_lamb: {
            id: 'meal_lamb',
            name: 'Lamb Meal',
            category: 'food',
            unit: 'serving',
            factor: 5.84,
            icon: '🍖',
            tip: 'Lamb produces nearly as much CO₂ as beef per serving'
        },
        meal_pork: {
            id: 'meal_pork',
            name: 'Pork Meal',
            category: 'food',
            unit: 'serving',
            factor: 1.72,
            icon: '🥓',
            tip: 'Pork has about 1/4 the carbon footprint of beef'
        },
        meal_chicken: {
            id: 'meal_chicken',
            name: 'Chicken Meal',
            category: 'food',
            unit: 'serving',
            factor: 1.82,
            icon: '🍗',
            tip: 'Poultry is one of the lower-emission meat options'
        },
        meal_fish: {
            id: 'meal_fish',
            name: 'Fish Meal',
            category: 'food',
            unit: 'serving',
            factor: 1.34,
            icon: '🐟',
            tip: 'Choose sustainably caught fish for lower environmental impact'
        },
        meal_vegetarian: {
            id: 'meal_vegetarian',
            name: 'Vegetarian Meal',
            category: 'food',
            unit: 'serving',
            factor: 0.51,
            icon: '🥗',
            tip: 'Vegetarian meals produce ~75% less CO₂ than beef meals'
        },
        meal_vegan: {
            id: 'meal_vegan',
            name: 'Vegan Meal',
            category: 'food',
            unit: 'serving',
            factor: 0.37,
            icon: '🌱',
            tip: 'A vegan diet can reduce food-related emissions by up to 73%'
        },
        coffee: {
            id: 'coffee',
            name: 'Cup of Coffee',
            category: 'food',
            unit: 'cup',
            factor: 0.21,
            icon: '☕',
            tip: 'Choose locally roasted beans and reusable cups'
        },
        milk_dairy: {
            id: 'milk_dairy',
            name: 'Dairy Milk',
            category: 'food',
            unit: 'liter',
            factor: 1.39,
            icon: '🥛',
            tip: 'Plant-based milks produce up to 80% less emissions'
        },
        milk_plant: {
            id: 'milk_plant',
            name: 'Plant-based Milk',
            category: 'food',
            unit: 'liter',
            factor: 0.42,
            icon: '🌾',
            tip: 'Oat milk has the lowest environmental impact among plant milks'
        },
        food_waste: {
            id: 'food_waste',
            name: 'Food Wasted',
            category: 'food',
            unit: 'kg',
            factor: 2.5,
            icon: '🗑️',
            tip: '1/3 of all food produced is wasted. Plan meals to reduce waste'
        },

        // ── Energy ──
        electricity: {
            id: 'electricity',
            name: 'Electricity Usage',
            category: 'energy',
            unit: 'kWh',
            factor: 0.42,
            icon: '💡',
            tip: 'Switch to LED bulbs — they use 75% less energy than incandescents'
        },
        natural_gas: {
            id: 'natural_gas',
            name: 'Natural Gas (Heating)',
            category: 'energy',
            unit: 'kWh',
            factor: 0.20,
            icon: '🔥',
            tip: 'Lowering your thermostat by 1°C saves ~300 kg CO₂/year'
        },
        ac_usage: {
            id: 'ac_usage',
            name: 'Air Conditioning',
            category: 'energy',
            unit: 'hours',
            factor: 0.73,
            icon: '❄️',
            tip: 'Set AC to 24°C instead of 20°C to save 20% energy'
        },
        heating: {
            id: 'heating',
            name: 'Space Heater',
            category: 'energy',
            unit: 'hours',
            factor: 0.63,
            icon: '🌡️',
            tip: 'Use a programmable thermostat to heat only when needed'
        },
        washing_machine: {
            id: 'washing_machine',
            name: 'Washing Machine Load',
            category: 'energy',
            unit: 'load',
            factor: 0.6,
            icon: '👕',
            tip: 'Wash at 30°C — it uses 57% less energy than 60°C'
        },
        dryer: {
            id: 'dryer',
            name: 'Clothes Dryer Load',
            category: 'energy',
            unit: 'load',
            factor: 2.4,
            icon: '🌀',
            tip: 'Line-drying saves ~2.4 kg CO₂ per load'
        },
        dishwasher: {
            id: 'dishwasher',
            name: 'Dishwasher Cycle',
            category: 'energy',
            unit: 'cycle',
            factor: 0.77,
            icon: '🍽️',
            tip: 'Run only full loads — half loads waste 50% more energy per dish'
        },
        hot_shower: {
            id: 'hot_shower',
            name: 'Hot Shower',
            category: 'energy',
            unit: 'minutes',
            factor: 0.11,
            icon: '🚿',
            tip: 'Cutting shower time by 2 mins saves ~20 kg CO₂/year'
        },
        streaming: {
            id: 'streaming',
            name: 'Video Streaming',
            category: 'energy',
            unit: 'hours',
            factor: 0.036,
            icon: '📺',
            tip: 'Lower streaming resolution when on mobile — HD uses 7x more energy than SD'
        },

        // ── Shopping ──
        clothing_new: {
            id: 'clothing_new',
            name: 'New Clothing Item',
            category: 'shopping',
            unit: 'item',
            factor: 10.0,
            icon: '👔',
            tip: 'Buy second-hand to avoid ~10 kg CO₂ per garment'
        },
        clothing_secondhand: {
            id: 'clothing_secondhand',
            name: 'Second-hand Clothing',
            category: 'shopping',
            unit: 'item',
            factor: 0.5,
            icon: '♻️',
            tip: 'Thrift shopping reduces fashion emissions by up to 95%'
        },
        smartphone: {
            id: 'smartphone',
            name: 'New Smartphone',
            category: 'shopping',
            unit: 'device',
            factor: 70.0,
            icon: '📱',
            tip: 'Keep your phone for 3+ years — manufacturing accounts for 80% of its emissions'
        },
        laptop: {
            id: 'laptop',
            name: 'New Laptop',
            category: 'shopping',
            unit: 'device',
            factor: 300.0,
            icon: '💻',
            tip: 'Refurbished electronics save significant manufacturing emissions'
        },
        furniture: {
            id: 'furniture',
            name: 'New Furniture Piece',
            category: 'shopping',
            unit: 'item',
            factor: 47.0,
            icon: '🪑',
            tip: 'Upcycling or buying used furniture dramatically cuts emissions'
        },
        online_order: {
            id: 'online_order',
            name: 'Online Order (Delivery)',
            category: 'shopping',
            unit: 'package',
            factor: 0.5,
            icon: '📦',
            tip: 'Consolidate orders to reduce delivery trips'
        },
        plastic_bag: {
            id: 'plastic_bag',
            name: 'Plastic Bag Used',
            category: 'shopping',
            unit: 'bag',
            factor: 0.033,
            icon: '🛒',
            tip: 'A reusable bag replaces ~500 plastic bags over its lifetime'
        },

        // ── Waste ──
        general_waste: {
            id: 'general_waste',
            name: 'General Waste (Landfill)',
            category: 'waste',
            unit: 'kg',
            factor: 0.58,
            icon: '🗑️',
            tip: 'Composting food waste can divert 30% of your trash from landfill'
        },
        recycling: {
            id: 'recycling',
            name: 'Recycling',
            category: 'waste',
            unit: 'kg',
            factor: -0.21,
            icon: '♻️',
            tip: 'Recycling aluminium saves 95% of the energy needed to make new aluminium'
        },
        composting: {
            id: 'composting',
            name: 'Composting',
            category: 'waste',
            unit: 'kg',
            factor: -0.1,
            icon: '🌿',
            tip: 'Compost enriches soil and reduces methane from landfills'
        },
        paper_waste: {
            id: 'paper_waste',
            name: 'Paper Waste',
            category: 'waste',
            unit: 'kg',
            factor: 1.1,
            icon: '📄',
            tip: 'Go digital where possible — 1 kg of paper produces 1.1 kg CO₂'
        },
        plastic_waste: {
            id: 'plastic_waste',
            name: 'Plastic Waste',
            category: 'waste',
            unit: 'kg',
            factor: 2.0,
            icon: '🧴',
            tip: 'Choose products with minimal plastic packaging'
        }
    };

    // ── Reference Data ──────────────────────────────────────────────
    const AVERAGES = {
        global: { yearly: 4700, label: 'Global Average' },
        us: { yearly: 16000, label: 'US Average' },
        eu: { yearly: 6800, label: 'EU Average' },
        uk: { yearly: 5500, label: 'UK Average' },
        india: { yearly: 1900, label: 'India Average' },
        china: { yearly: 7600, label: 'China Average' },
        target_2030: { yearly: 2500, label: '2030 Climate Target' }
    };

    // ── Calculation Engine ──────────────────────────────────────────

    /**
     * Calculate CO₂ for a single activity
     * @param {string} activityId 
     * @param {number} quantity 
     * @returns {number} kg CO₂e
     */
    function calculateEmission(activityId, quantity) {
        const activity = ACTIVITIES[activityId];
        if (!activity) return 0;
        return Math.round((activity.factor * quantity) * 100) / 100;
    }

    /**
     * Calculate total emissions from an array of logged entries
     * @param {Array} entries - [{activityId, quantity, date}]
     * @returns {number} total kg CO₂e
     */
    function calculateTotal(entries) {
        return entries.reduce((total, entry) => {
            return total + calculateEmission(entry.activityId, entry.quantity);
        }, 0);
    }

    /**
     * Calculate emissions by category
     * @param {Array} entries
     * @returns {Object} { transport: X, food: Y, ... }
     */
    function calculateByCategory(entries) {
        const breakdown = {};
        Object.keys(CATEGORIES).forEach(cat => breakdown[cat] = 0);

        entries.forEach(entry => {
            const activity = ACTIVITIES[entry.activityId];
            if (activity) {
                breakdown[activity.category] += calculateEmission(entry.activityId, entry.quantity);
            }
        });

        // Round values
        Object.keys(breakdown).forEach(key => {
            breakdown[key] = Math.round(breakdown[key] * 100) / 100;
        });

        return breakdown;
    }

    /**
     * Get daily breakdown for the last N days
     * @param {Array} entries
     * @param {number} days
     * @returns {Array} [{date, total, breakdown}]
     */
    function getDailyBreakdown(entries, days = 30) {
        const result = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];

            const dayEntries = entries.filter(e => e.date === dateStr);
            result.push({
                date: dateStr,
                total: Math.round(calculateTotal(dayEntries) * 100) / 100,
                breakdown: calculateByCategory(dayEntries)
            });
        }

        return result;
    }

    /**
     * Get weekly totals for the last N weeks
     * @param {Array} entries
     * @param {number} weeks
     * @returns {Array}
     */
    function getWeeklyBreakdown(entries, weeks = 12) {
        const result = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = weeks - 1; i >= 0; i--) {
            const weekEnd = new Date(today);
            weekEnd.setDate(weekEnd.getDate() - (i * 7));
            const weekStart = new Date(weekEnd);
            weekStart.setDate(weekStart.getDate() - 6);

            const startStr = weekStart.toISOString().split('T')[0];
            const endStr = weekEnd.toISOString().split('T')[0];

            const weekEntries = entries.filter(e => e.date >= startStr && e.date <= endStr);
            result.push({
                weekStart: startStr,
                weekEnd: endStr,
                total: Math.round(calculateTotal(weekEntries) * 100) / 100,
                breakdown: calculateByCategory(weekEntries),
                label: `${weekStart.getDate()}/${weekStart.getMonth() + 1}`
            });
        }

        return result;
    }

    /**
     * Estimate yearly emissions from recent data
     * @param {Array} entries
     * @returns {number} projected yearly kg CO₂e
     */
    function estimateYearly(entries) {
        if (entries.length === 0) return 0;

        const dates = entries.map(e => new Date(e.date));
        const minDate = new Date(Math.min(...dates));
        const maxDate = new Date(Math.max(...dates));
        const daySpan = Math.max(1, (maxDate - minDate) / (1000 * 60 * 60 * 24) + 1);

        const total = calculateTotal(entries);
        const dailyAvg = total / daySpan;
        return Math.round(dailyAvg * 365);
    }

    /**
     * Get activities for a specific category
     * @param {string} categoryId
     * @returns {Array}
     */
    function getActivitiesByCategory(categoryId) {
        return Object.values(ACTIVITIES).filter(a => a.category === categoryId);
    }

    /**
     * Format CO₂ amount with appropriate units
     * @param {number} kgCO2
     * @returns {string}
     */
    function formatCO2(kgCO2) {
        if (Math.abs(kgCO2) >= 1000) {
            return `${(kgCO2 / 1000).toFixed(1)}t`;
        }
        if (Math.abs(kgCO2) >= 10) {
            return `${Math.round(kgCO2)}kg`;
        }
        return `${kgCO2.toFixed(1)}kg`;
    }

    /**
     * Get equivalent comparisons for a CO₂ amount
     * @param {number} kgCO2
     * @returns {Array} [{text, icon}]
     */
    function getEquivalents(kgCO2) {
        const equivalents = [];
        if (kgCO2 <= 0) return equivalents;

        const treeDays = Math.round(kgCO2 / 0.06); // A tree absorbs ~22kg/year ≈ 0.06kg/day
        if (treeDays > 0) {
            equivalents.push({
                text: `${treeDays} day${treeDays !== 1 ? 's' : ''} of a tree absorbing CO₂`,
                icon: '🌳'
            });
        }

        const drivingKm = Math.round(kgCO2 / 0.21);
        if (drivingKm > 0) {
            equivalents.push({
                text: `Driving ${drivingKm} km in a petrol car`,
                icon: '🚗'
            });
        }

        const smartphones = Math.round(kgCO2 / 0.008); // ~8g per full charge
        if (smartphones > 0 && smartphones < 100000) {
            equivalents.push({
                text: `Charging a smartphone ${smartphones.toLocaleString()} times`,
                icon: '📱'
            });
        }

        return equivalents;
    }

    // ── Did You Know? Facts ─────────────────────────────────────────
    const FACTS = [
        { text: 'If food waste were a country, it would be the 3rd largest emitter of greenhouse gases.', icon: '🌍' },
        { text: 'The fashion industry produces 10% of global carbon emissions — more than aviation and shipping combined.', icon: '👗' },
        { text: 'Switching from beef to chicken just once a week saves the equivalent of driving 1,200 km per year.', icon: '🍗' },
        { text: 'LED light bulbs use 75% less energy and last 25 times longer than incandescent bulbs.', icon: '💡' },
        { text: 'A single tree absorbs approximately 22 kg of CO₂ per year.', icon: '🌲' },
        { text: 'Recycling one aluminium can saves enough energy to run a TV for 3 hours.', icon: '♻️' },
        { text: 'The internet generates about 3.7% of global greenhouse gas emissions — similar to the airline industry.', icon: '🌐' },
        { text: 'Composting at home can divert up to 150 kg of food waste from landfills annually.', icon: '🌿' },
        { text: 'Taking a 5-minute shorter shower every day saves 34 kg CO₂ per year.', icon: '🚿' },
        { text: 'Carpooling with one other person cuts your commute emissions in half.', icon: '🚗' },
        { text: 'A vegan diet has the lowest carbon footprint at just 1.5 tonnes CO₂e per year from food.', icon: '🥦' },
        { text: 'Air-drying clothes instead of using a dryer can save up to 900 kg CO₂ per year.', icon: '👕' },
        { text: 'Buildings account for nearly 40% of global energy-related CO₂ emissions.', icon: '🏢' },
        { text: 'Using a reusable water bottle can prevent ~156 plastic bottles from entering landfills each year.', icon: '💧' },
        { text: 'Electric vehicles produce 50-70% less CO₂ than petrol cars over their lifetime.', icon: '⚡' }
    ];

    function getRandomFact() {
        return FACTS[Math.floor(Math.random() * FACTS.length)];
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        CATEGORIES,
        ACTIVITIES,
        AVERAGES,
        FACTS,
        calculateEmission,
        calculateTotal,
        calculateByCategory,
        getDailyBreakdown,
        getWeeklyBreakdown,
        estimateYearly,
        getActivitiesByCategory,
        formatCO2,
        getEquivalents,
        getRandomFact
    };
})();
