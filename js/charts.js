/**
 * EcoTrack — Canvas-based Charts
 * 
 * Pure Canvas charting with animations, tooltips, and responsive sizing.
 * No external libraries required.
 */

const Charts = (() => {
    'use strict';

    const ANIMATION_DURATION = 800;
    const FONT_FAMILY = "'Inter', sans-serif";

    // ── Utility ─────────────────────────────────────────────────────

    function getDevicePixelRatio() {
        return window.devicePixelRatio || 1;
    }

    function setupCanvas(canvas, width, height) {
        const dpr = getDevicePixelRatio();
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        return ctx;
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function easeOutQuart(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    // ── Donut Chart ─────────────────────────────────────────────────

    /**
     * Render an animated donut chart
     * @param {HTMLCanvasElement} canvas
     * @param {Object} data - { labels: [], values: [], colors: [] }
     * @param {Object} options
     */
    function drawDonut(canvas, data, options = {}) {
        const container = canvas.parentElement;
        const size = Math.min(container.clientWidth, options.maxSize || 280);
        const ctx = setupCanvas(canvas, size, size);
        const centerX = size / 2;
        const centerY = size / 2;
        const radius = size * 0.38;
        const lineWidth = size * 0.12;
        const total = data.values.reduce((a, b) => a + b, 0);

        if (total === 0) {
            drawEmptyDonut(ctx, centerX, centerY, radius, lineWidth, size);
            return;
        }

        let startTime = null;

        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / ANIMATION_DURATION, 1);
            const easedProgress = easeOutCubic(progress);

            ctx.clearRect(0, 0, size, size);

            // Background ring
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = lineWidth;
            ctx.stroke();

            // Data segments
            let currentAngle = -Math.PI / 2;
            const totalAngle = Math.PI * 2 * easedProgress;

            data.values.forEach((value, i) => {
                if (value <= 0) return;
                const sliceAngle = (value / total) * totalAngle;
                
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
                ctx.strokeStyle = data.colors[i];
                ctx.lineWidth = lineWidth;
                ctx.lineCap = 'round';
                ctx.stroke();

                currentAngle += sliceAngle;
            });

            // Center text
            ctx.fillStyle = '#F1F5F9';
            ctx.font = `700 ${size * 0.1}px ${FONT_FAMILY}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const displayTotal = (total * easedProgress);
            ctx.fillText(CarbonData.formatCO2(displayTotal), centerX, centerY - size * 0.02);
            
            ctx.fillStyle = '#94A3B8';
            ctx.font = `400 ${size * 0.05}px ${FONT_FAMILY}`;
            ctx.fillText('CO₂', centerX, centerY + size * 0.07);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    }

    function drawEmptyDonut(ctx, cx, cy, radius, lineWidth, size) {
        ctx.clearRect(0, 0, size, size);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = `500 ${size * 0.07}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('No data yet', cx, cy);
    }

    // ── Line Chart ──────────────────────────────────────────────────

    /**
     * Render an animated line chart with gradient fill
     * @param {HTMLCanvasElement} canvas
     * @param {Object} data - { labels: [], values: [], color: string }
     * @param {Object} options
     */
    function drawLineChart(canvas, data, options = {}) {
        const container = canvas.parentElement;
        const width = container.clientWidth;
        const height = options.height || 220;
        const ctx = setupCanvas(canvas, width, height);
        
        const padding = { top: 20, right: 20, bottom: 40, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        const maxVal = Math.max(...data.values, 1);
        const minVal = 0;
        const color = options.color || '#10B981';

        if (data.values.length === 0) {
            drawEmptyChart(ctx, width, height, 'Log activities to see trends');
            return;
        }

        let startTime = null;

        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / ANIMATION_DURATION, 1);
            const easedProgress = easeOutQuart(progress);

            ctx.clearRect(0, 0, width, height);

            // Grid lines
            const gridLines = 5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
            ctx.lineWidth = 1;
            for (let i = 0; i <= gridLines; i++) {
                const y = padding.top + (chartHeight / gridLines) * i;
                ctx.beginPath();
                ctx.moveTo(padding.left, y);
                ctx.lineTo(width - padding.right, y);
                ctx.stroke();

                // Y-axis labels
                const val = maxVal - (maxVal / gridLines) * i;
                ctx.fillStyle = '#64748B';
                ctx.font = `400 10px ${FONT_FAMILY}`;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(CarbonData.formatCO2(val), padding.left - 8, y);
            }

            // X-axis labels
            const labelStep = Math.max(1, Math.floor(data.labels.length / 7));
            data.labels.forEach((label, i) => {
                if (i % labelStep === 0 || i === data.labels.length - 1) {
                    const x = padding.left + (chartWidth / (data.labels.length - 1 || 1)) * i;
                    ctx.fillStyle = '#64748B';
                    ctx.font = `400 10px ${FONT_FAMILY}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    ctx.fillText(label, x, height - padding.bottom + 10);
                }
            });

            // Draw line & gradient fill
            const points = data.values.map((val, i) => ({
                x: padding.left + (chartWidth / (data.values.length - 1 || 1)) * i,
                y: padding.top + chartHeight - (val / maxVal) * chartHeight * easedProgress
            }));

            if (points.length > 1) {
                // Gradient fill
                const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
                gradient.addColorStop(0, color + '30');
                gradient.addColorStop(1, color + '05');

                ctx.beginPath();
                ctx.moveTo(points[0].x, height - padding.bottom);
                points.forEach(p => ctx.lineTo(p.x, p.y));
                ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
                ctx.closePath();
                ctx.fillStyle = gradient;
                ctx.fill();

                // Line
                ctx.beginPath();
                ctx.moveTo(points[0].x, points[0].y);
                for (let i = 1; i < points.length; i++) {
                    // Smooth curve
                    const xc = (points[i].x + points[i - 1].x) / 2;
                    const yc = (points[i].y + points[i - 1].y) / 2;
                    ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
                }
                ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
                ctx.strokeStyle = color;
                ctx.lineWidth = 2.5;
                ctx.lineJoin = 'round';
                ctx.stroke();

                // Data points
                if (progress >= 0.8) {
                    const dotProgress = (progress - 0.8) / 0.2;
                    points.forEach(p => {
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, 3 * dotProgress, 0, Math.PI * 2);
                        ctx.fillStyle = color;
                        ctx.fill();
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, 1.5 * dotProgress, 0, Math.PI * 2);
                        ctx.fillStyle = '#0F172A';
                        ctx.fill();
                    });
                }
            }

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    }

    // ── Bar Chart ───────────────────────────────────────────────────

    /**
     * Render an animated bar chart
     * @param {HTMLCanvasElement} canvas
     * @param {Object} data - { labels: [], values: [], colors: [] }
     * @param {Object} options
     */
    function drawBarChart(canvas, data, options = {}) {
        const container = canvas.parentElement;
        const width = container.clientWidth;
        const height = options.height || 220;
        const ctx = setupCanvas(canvas, width, height);

        const padding = { top: 20, right: 20, bottom: 40, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        const maxVal = Math.max(...data.values, 1);

        if (data.values.length === 0 || data.values.every(v => v === 0)) {
            drawEmptyChart(ctx, width, height, 'No data for this period');
            return;
        }

        let startTime = null;

        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / ANIMATION_DURATION, 1);
            const easedProgress = easeOutCubic(progress);

            ctx.clearRect(0, 0, width, height);

            // Grid lines
            const gridLines = 4;
            for (let i = 0; i <= gridLines; i++) {
                const y = padding.top + (chartHeight / gridLines) * i;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(padding.left, y);
                ctx.lineTo(width - padding.right, y);
                ctx.stroke();

                const val = maxVal - (maxVal / gridLines) * i;
                ctx.fillStyle = '#64748B';
                ctx.font = `400 10px ${FONT_FAMILY}`;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(CarbonData.formatCO2(val), padding.left - 8, y);
            }

            const barWidth = Math.min(40, (chartWidth / data.values.length) * 0.6);
            const gap = (chartWidth - barWidth * data.values.length) / (data.values.length + 1);

            data.values.forEach((value, i) => {
                const barHeight = (value / maxVal) * chartHeight * easedProgress;
                const x = padding.left + gap + (barWidth + gap) * i;
                const y = padding.top + chartHeight - barHeight;

                // Bar with rounded top
                const radius = Math.min(4, barWidth / 2);
                const color = data.colors ? data.colors[i] : '#10B981';
                
                // Gradient bar
                const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartHeight);
                gradient.addColorStop(0, color);
                gradient.addColorStop(1, color + '60');
                
                ctx.beginPath();
                ctx.moveTo(x, padding.top + chartHeight);
                ctx.lineTo(x, y + radius);
                ctx.quadraticCurveTo(x, y, x + radius, y);
                ctx.lineTo(x + barWidth - radius, y);
                ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + radius);
                ctx.lineTo(x + barWidth, padding.top + chartHeight);
                ctx.closePath();
                ctx.fillStyle = gradient;
                ctx.fill();

                // Label
                ctx.fillStyle = '#94A3B8';
                ctx.font = `400 10px ${FONT_FAMILY}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top';
                const label = data.labels[i].length > 6 ? data.labels[i].substring(0, 5) + '…' : data.labels[i];
                ctx.fillText(label, x + barWidth / 2, height - padding.bottom + 8);
            });

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    }

    // ── Horizontal Bar Chart (for category comparisons) ─────────

    function drawHorizontalBar(canvas, data, options = {}) {
        const container = canvas.parentElement;
        const width = container.clientWidth;
        const barHeight = 32;
        const gap = 12;
        const height = (barHeight + gap) * data.labels.length + 20;
        const ctx = setupCanvas(canvas, width, height);

        const padding = { left: 80, right: 20 };
        const chartWidth = width - padding.left - padding.right;
        const maxVal = Math.max(...data.values, 1);

        let startTime = null;

        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / ANIMATION_DURATION, 1);
            const easedProgress = easeOutCubic(progress);

            ctx.clearRect(0, 0, width, height);

            data.labels.forEach((label, i) => {
                const y = 10 + (barHeight + gap) * i;
                const barW = (data.values[i] / maxVal) * chartWidth * easedProgress;
                const color = data.colors ? data.colors[i] : '#10B981';

                // Background bar
                ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                roundRect(ctx, padding.left, y, chartWidth, barHeight, 6);
                ctx.fill();

                // Value bar
                if (barW > 0) {
                    const gradient = ctx.createLinearGradient(padding.left, 0, padding.left + barW, 0);
                    gradient.addColorStop(0, color);
                    gradient.addColorStop(1, color + '80');
                    ctx.fillStyle = gradient;
                    roundRect(ctx, padding.left, y, Math.max(barW, 8), barHeight, 6);
                    ctx.fill();
                }

                // Label
                ctx.fillStyle = '#CBD5E1';
                ctx.font = `500 12px ${FONT_FAMILY}`;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(label, padding.left - 10, y + barHeight / 2);

                // Value
                ctx.fillStyle = '#F1F5F9';
                ctx.font = `600 11px ${FONT_FAMILY}`;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                const displayVal = CarbonData.formatCO2(data.values[i] * easedProgress);
                ctx.fillText(displayVal, padding.left + barW + 8, y + barHeight / 2);
            });

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    }

    // ── Progress Ring ───────────────────────────────────────────────

    function drawProgressRing(canvas, percentage, options = {}) {
        const size = options.size || 120;
        const ctx = setupCanvas(canvas, size, size);
        const cx = size / 2;
        const cy = size / 2;
        const radius = size * 0.38;
        const lineWidth = size * 0.1;
        const color = options.color || '#10B981';
        const bgColor = options.bgColor || 'rgba(255, 255, 255, 0.08)';

        let startTime = null;

        function animate(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / ANIMATION_DURATION, 1);
            const easedProgress = easeOutCubic(progress);

            ctx.clearRect(0, 0, size, size);

            // Background ring
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = bgColor;
            ctx.lineWidth = lineWidth;
            ctx.stroke();

            // Progress arc
            const endAngle = -Math.PI / 2 + (Math.PI * 2 * (Math.min(percentage, 100) / 100)) * easedProgress;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
            ctx.strokeStyle = percentage > 100 ? '#EF4444' : color;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Center text
            const displayPct = Math.round(percentage * easedProgress);
            ctx.fillStyle = '#F1F5F9';
            ctx.font = `700 ${size * 0.16}px ${FONT_FAMILY}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${displayPct}%`, cx, cy - 2);

            if (options.label) {
                ctx.fillStyle = '#94A3B8';
                ctx.font = `400 ${size * 0.09}px ${FONT_FAMILY}`;
                ctx.fillText(options.label, cx, cy + size * 0.12);
            }

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    }

    // ── Helper ──────────────────────────────────────────────────────

    function roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function drawEmptyChart(ctx, width, height, message) {
        ctx.fillStyle = '#475569';
        ctx.font = `400 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(message, width / 2, height / 2);
    }

    // ── Public API ──────────────────────────────────────────────────
    return {
        drawDonut,
        drawLineChart,
        drawBarChart,
        drawHorizontalBar,
        drawProgressRing
    };
})();
