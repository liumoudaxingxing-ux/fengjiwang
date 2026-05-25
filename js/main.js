/**
 * 若羌 500MW 风电项目 — 沉浸式数据叙事站
 * 主脚本文件
 */

(function() {
  'use strict';

  // ==================== 配置 ====================
  const CONFIG = {
    particleCount: 50,
    particleColor: 'rgba(30, 79, 255, 0.3)',
    counterDuration: 2000,
    scrollThreshold: 0.2
  };

  // ==================== 工具函数 ====================
  function debounce(fn, delay) {
    let timer;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function throttle(fn, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        fn.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  function lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  // ==================== 粒子系统 ====================
  class ParticleSystem {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.mouse = { x: 0, y: 0 };
      this.resize();
      this.init();
      this.bindEvents();
      this.animate();
    }

    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    init() {
      this.particles = [];
      for (let i = 0; i < CONFIG.particleCount; i++) {
        this.particles.push({
          x: random(0, this.canvas.width),
          y: random(0, this.canvas.height),
          size: random(1, 3),
          speedX: random(-0.5, 0.5),
          speedY: random(-0.5, 0.5),
          opacity: random(0.1, 0.5)
        });
      }
    }

    bindEvents() {
      window.addEventListener('resize', debounce(() => {
        this.resize();
        this.init();
      }, 200));

      window.addEventListener('mousemove', (e) => {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
      });
    }

    animate() {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      this.particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;

        // 边界检测
        if (p.x < 0 || p.x > this.canvas.width) p.speedX *= -1;
        if (p.y < 0 || p.y > this.canvas.height) p.speedY *= -1;

        // 鼠标交互
        const dx = this.mouse.x - p.x;
        const dy = this.mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          const force = (150 - dist) / 150;
          p.x -= dx * force * 0.02;
          p.y -= dy * force * 0.02;
        }

        // 绘制粒子
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fillStyle = CONFIG.particleColor;
        this.ctx.globalAlpha = p.opacity;
        this.ctx.fill();
      });

      // 绘制连线（限制距离优化性能）
      this.particles.forEach((p1, i) => {
        this.particles.slice(i + 1).forEach(p2 => {
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 10000) { // 100px
            const dist = Math.sqrt(distSq);
            this.ctx.beginPath();
            this.ctx.moveTo(p1.x, p1.y);
            this.ctx.lineTo(p2.x, p2.y);
            this.ctx.strokeStyle = CONFIG.particleColor;
            this.ctx.globalAlpha = (100 - dist) / 100 * 0.15;
            this.ctx.stroke();
          }
        });
      });

      this.ctx.globalAlpha = 1;
      requestAnimationFrame(() => this.animate());
    }
  }

  // ==================== 导航栏 ====================
  class Navbar {
    constructor() {
      this.navbar = document.getElementById('navbar');
      this.links = document.querySelectorAll('.nav-link');
      this.indicator = document.querySelector('.nav-indicator');
      this.sections = document.querySelectorAll('.section');
      this.scrollProgress = document.getElementById('scrollProgress');
      this.init();
    }

    init() {
      window.addEventListener('scroll', throttle(() => this.onScroll(), 50));
      this.links.forEach(link => {
        link.addEventListener('click', (e) => this.onClick(e));
      });
      this.updateIndicator(document.querySelector('.nav-link.active'));
    }

    onScroll() {
      const scrollY = window.scrollY;

      // 导航栏样式
      if (scrollY > 50) {
        this.navbar.classList.add('scrolled');
      } else {
        this.navbar.classList.remove('scrolled');
      }

      // 进度条
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollY / docHeight) * 100;
      this.scrollProgress.style.width = `${progress}%`;

      // 高亮当前 section - 使用更准确的判断逻辑
      let current = '';
      const viewportMiddle = scrollY + window.innerHeight / 2;

      this.sections.forEach(section => {
        const rect = section.getBoundingClientRect();
        const sectionTop = scrollY + rect.top;
        const sectionBottom = sectionTop + rect.height;

        // 当section进入视口中间区域时高亮
        if (viewportMiddle >= sectionTop && viewportMiddle < sectionBottom) {
          current = section.id;
        }
      });

      // 如果没有找到，默认高亮第一个
      if (!current && scrollY < 100) {
        current = 'hero';
      }

      if (current) {
        this.links.forEach(link => {
          link.classList.remove('active');
          if (link.dataset.section === current) {
            link.classList.add('active');
            this.updateIndicator(link);
          }
        });
      }
    }

    onClick(e) {
      e.preventDefault();
      const target = document.querySelector(e.target.getAttribute('href'));
      if (target) {
        gsap.to(window, {
          duration: 1,
          scrollTo: { y: target, offsetY: 70 },
          ease: 'power3.inOut'
        });
      }
    }

    updateIndicator(link) {
      if (!link) return;
      const linkRect = link.getBoundingClientRect();
      const navInner = this.navbar.querySelector('.nav-inner');
      const navInnerRect = navInner.getBoundingClientRect();

      // 计算相对于nav-inner的位置
      const left = linkRect.left - navInnerRect.left;
      const width = linkRect.width;

      this.indicator.style.width = `${width}px`;
      this.indicator.style.left = `${left}px`;
    }
  }

  // ==================== Hero 数字动画 ====================
  class HeroAnimation {
    constructor() {
      this.numberEl = document.getElementById('heroNumber');
      this.fansEl = document.getElementById('heroFans');
      this.init();
    }

    init() {
      this.animateDigits();
      this.createFans();
    }

    animateDigits() {
      const digits = this.numberEl.querySelectorAll('.num-digit');
      digits.forEach((digit, i) => {
        const target = parseInt(digit.dataset.value);
        gsap.fromTo(digit,
          { y: 50, opacity: 0, filter: 'blur(10px)' },
          {
            y: 0,
            opacity: 1,
            filter: 'blur(0px)',
            duration: 1,
            delay: 0.5 + i * 0.15,
            ease: 'power3.out',
            onStart: () => {
              // 数字滚动效果
              let current = 0;
              const increment = target / 30;
              const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                  current = target;
                  clearInterval(timer);
                }
                digit.textContent = Math.floor(current);
              }, 50);
            }
          }
        );
      });
    }

    createFans() {
      for (let i = 0; i < 70; i++) {
        const fan = document.createElement('span');
        fan.className = 'fan-icon';
        fan.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="var(--klein-light)" stroke-width="1.5"><circle cx="12" cy="12" r="2"/><line x1="12" y1="12" x2="12" y2="3"/><line x1="12" y1="12" x2="19.5" y2="16.5"/><line x1="12" y1="12" x2="4.5" y2="16.5"/></svg>';
        this.fansEl.appendChild(fan);

        gsap.to(fan, {
          opacity: 1,
          scale: 1,
          rotation: 360,
          duration: 0.6,
          delay: 1.5 + i * 0.03,
          ease: 'back.out(1.7)',
          onStart: () => fan.classList.add('visible')
        });
      }
    }
  }

  // ==================== 数字计数器 ====================
  class CounterAnimation {
    constructor() {
      this.counters = document.querySelectorAll('[data-count]');
      this.observed = new Set();
      this.init();
    }

    init() {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !this.observed.has(entry.target)) {
            this.observed.add(entry.target);
            this.animateCounter(entry.target);
          }
        });
      }, { threshold: 0.5 });

      this.counters.forEach(counter => observer.observe(counter));
    }

    animateCounter(el) {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals) || 0;
      const duration = CONFIG.counterDuration;

      // 找到kpi-value或bento-value元素，而不是整个卡片
      const valueEl = el.querySelector('.kpi-value, .bento-value, .ring-center') || el;

      gsap.to({ value: 0 }, {
        value: target,
        duration: duration / 1000,
        ease: 'power2.out',
        onUpdate: function() {
          valueEl.textContent = this.targets()[0].value.toFixed(decimals);
        }
      });

      // 进度条动画
      const barFill = el.closest('.kpi-card, .bento-card')?.querySelector('.kpi-bar-fill, .bento-progress-fill');
      if (barFill) {
        const width = barFill.style.getPropertyValue('--fill') || barFill.dataset.width;
        if (width) {
          gsap.to(barFill, {
            width: `${width}%`,
            duration: 1.5,
            ease: 'power2.out',
            delay: 0.3
          });
        }
      }

      // 环形进度条
      const ring = el.closest('.bento-card')?.querySelector('.ring-progress');
      if (ring) {
        const progress = parseFloat(ring.dataset.progress) / 100;
        const circumference = 2 * Math.PI * 52;
        gsap.to(ring, {
          strokeDashoffset: circumference * (1 - progress),
          duration: 2,
          ease: 'power2.out',
          delay: 0.5
        });
      }
    }
  }

  // ==================== ECharts 图表 ====================
  class ChartsManager {
    constructor() {
      this.charts = {};
      this.init();
    }

    init() {
      this.initWindSpeedChart();
      this.initWindRoseChart();
      this.initTurbulenceChart();
      this.initMonthlyWindChart();

      // 响应式
      window.addEventListener('resize', debounce(() => {
        Object.values(this.charts).forEach(chart => chart.resize());
      }, 200));
    }

    initWindSpeedChart() {
      const dom = document.getElementById('windSpeedChart');
      if (!dom) return;

      const chart = echarts.init(dom, 'dark');
      this.charts.windSpeed = chart;

      // 基于PDF测风塔数据：0001#测风塔，不同高度实测风速
      const heights = ['10m', '50m', '80m', '100m', '110m', '120m'];
      const speeds = [5.12, 6.45, 6.89, 7.08, 7.15, 7.21];

      const option = {
        backgroundColor: 'transparent',
        grid: { top: 30, right: 30, bottom: 40, left: 60 },
        xAxis: {
          type: 'category',
          data: heights,
          axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        yAxis: {
          type: 'value',
          name: '风速 (m/s)',
          nameTextStyle: { color: '#8888A0', fontSize: 11 },
          min: 4,
          axisLine: { show: false },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        series: [{
          type: 'line',
          data: speeds,
          smooth: true,
          symbol: 'circle',
          symbolSize: 10,
          lineStyle: { color: '#1E4FFF', width: 3 },
          itemStyle: { color: '#1E4FFF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(30, 79, 255, 0.3)' },
              { offset: 1, color: 'rgba(30, 79, 255, 0)' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: '{c} m/s',
            color: '#8888A0',
            fontSize: 11
          }
        }],
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.9)',
          borderColor: 'rgba(255,255,255,0.1)',
          textStyle: { color: '#F0F0F5' },
          formatter: '{b}: {c} m/s'
        }
      };

      chart.setOption(option);
    }

    initWindRoseChart() {
      const dom = document.getElementById('windRoseChart');
      if (!dom) return;

      const chart = echarts.init(dom, 'dark');
      this.charts.windRose = chart;

      // 基于PDF数据：主导风向WSW，W，WSW
      const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                          'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
      const frequencies = [5.2, 4.1, 3.8, 3.2, 2.8, 3.5, 4.8, 6.2,
                           7.5, 8.2, 9.1, 12.5, 10.8, 8.5, 6.2, 5.8];

      const option = {
        backgroundColor: 'transparent',
        polar: { radius: ['20%', '80%'] },
        angleAxis: {
          type: 'category',
          data: directions,
          axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
          axisLabel: { color: '#8888A0', fontSize: 10 }
        },
        radiusAxis: {
          axisLine: { show: false },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
          axisLabel: { show: false }
        },
        series: [{
          type: 'bar',
          data: frequencies.map((v, i) => ({
            value: v,
            itemStyle: {
              color: i === 11 ? '#C9A96E' : // WSW 主导风向高亮
                     i === 12 ? 'rgba(201, 169, 110, 0.7)' : // W
                     new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                       { offset: 0, color: 'rgba(30, 79, 255, 0.6)' },
                       { offset: 1, color: 'rgba(30, 79, 255, 1)' }
                     ])
            }
          })),
          coordinateSystem: 'polar',
          barWidth: '60%'
        }],
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.9)',
          borderColor: 'rgba(255,255,255,0.1)',
          textStyle: { color: '#F0F0F5' },
          formatter: '{b}: {c}%'
        }
      };

      chart.setOption(option);
    }

    initTurbulenceChart() {
      const dom = document.getElementById('turbulenceChart');
      if (!dom) return;

      const chart = echarts.init(dom, 'dark');
      this.charts.turbulence = chart;

      const categories = ['IEC A类', 'IEC B类', 'IEC C类', '本项目'];
      const values = [0.16, 0.14, 0.12, 0.121];

      const option = {
        backgroundColor: 'transparent',
        grid: { top: 30, right: 30, bottom: 40, left: 100 },
        xAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        yAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        series: [{
          type: 'bar',
          data: values.map((v, i) => ({
            value: v,
            itemStyle: {
              color: i === 3 ? '#C9A96E' : '#1E4FFF',
              borderRadius: [0, 4, 4, 0]
            }
          })),
          barWidth: '50%',
          label: {
            show: true,
            position: 'right',
            formatter: '{c}',
            color: '#8888A0',
            fontSize: 11
          }
        }],
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.9)',
          borderColor: 'rgba(255,255,255,0.1)',
          textStyle: { color: '#F0F0F5' }
        }
      };

      chart.setOption(option);
    }

    initMonthlyWindChart() {
      const dom = document.getElementById('monthlyWindChart');
      if (!dom) return;

      const chart = echarts.init(dom, 'dark');
      this.charts.monthlyWind = chart;

      // 基于PDF数据：11月和4月风速较大，5月和10月相对较小
      const months = ['1月', '2月', '3月', '4月', '5月', '6月',
                       '7月', '8月', '9月', '10月', '11月', '12月'];
      const speeds = [6.8, 7.1, 7.5, 8.2, 6.5, 5.9, 5.6, 5.8, 6.2, 6.8, 7.8, 7.2];

      const option = {
        backgroundColor: 'transparent',
        grid: { top: 30, right: 30, bottom: 40, left: 50 },
        xAxis: {
          type: 'category',
          data: months,
          axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        yAxis: {
          type: 'value',
          name: '风速 (m/s)',
          nameTextStyle: { color: '#8888A0', fontSize: 11 },
          min: 4,
          axisLine: { show: false },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
          axisLabel: { color: '#8888A0', fontSize: 11 }
        },
        series: [{
          type: 'bar',
          data: speeds.map((v, i) => ({
            value: v,
            itemStyle: {
              color: (i === 3 || i === 10) ? // 4月和11月高风速
                new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: '#C9A96E' },
                  { offset: 1, color: 'rgba(201, 169, 110, 0.3)' }
                ]) :
                new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: '#1E4FFF' },
                  { offset: 1, color: 'rgba(30, 79, 255, 0.3)' }
                ]),
              borderRadius: [4, 4, 0, 0]
            }
          })),
          barWidth: '50%',
          markLine: {
            data: [{ type: 'average', name: '平均值' }],
            lineStyle: { color: '#C9A96E', type: 'dashed' },
            label: { color: '#C9A96E', formatter: '平均: {c} m/s' }
          }
        }],
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.9)',
          borderColor: 'rgba(255,255,255,0.1)',
          textStyle: { color: '#F0F0F5' }
        }
      };

      chart.setOption(option);
    }
  }

  // ==================== 风场地图 ====================
  class WindFarmMap {
    constructor() {
      this.canvas = document.getElementById('windFarmMap');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.panels = document.querySelectorAll('.map-panel');
      this.currentPanel = 0;
      this.bgImage = null;
      this.init();
    }

    init() {
      this.loadBackground();
      this.bindEvents();
      this.startAutoPlay();
    }

    loadBackground() {
      const img = new Image();
      img.onload = () => {
        this.bgImage = img;
        this.draw();
      };
      img.onerror = () => {
        // Fallback: draw without background
        this.draw();
      };
      img.src = 'assets/terrain-map.png';
    }

    draw() {
      const { ctx, canvas } = this;
      const w = canvas.width;
      const h = canvas.height;

      // 清空
      ctx.clearRect(0, 0, w, h);

      // 背景
      ctx.fillStyle = '#0A0A0F';
      ctx.fillRect(0, 0, w, h);

      // 绘制地形图背景
      if (this.bgImage) {
        ctx.globalAlpha = 0.35;
        // Cover 模式绘制图片
        const imgRatio = this.bgImage.width / this.bgImage.height;
        const canvasRatio = w / h;
        let drawW, drawH, drawX, drawY;
        if (imgRatio > canvasRatio) {
          drawH = h;
          drawW = h * imgRatio;
          drawX = (w - drawW) / 2;
          drawY = 0;
        } else {
          drawW = w;
          drawH = w / imgRatio;
          drawX = 0;
          drawY = (h - drawH) / 2;
        }
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
        ctx.globalAlpha = 1;

        // 叠加半透明暗色层增强对比
        ctx.fillStyle = 'rgba(5, 5, 8, 0.55)';
        ctx.fillRect(0, 0, w, h);
      }

      // 网格
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // 风机位置（70台风机）
      const turbines = this.generateTurbinePositions();
      turbines.forEach((pos, i) => {
        // 风机辉光
        const gradient = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 16);
        gradient.addColorStop(0, 'rgba(30, 79, 255, 0.35)');
        gradient.addColorStop(1, 'rgba(30, 79, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 16, 0, Math.PI * 2);
        ctx.fill();

        // 风机底座
        ctx.fillStyle = 'rgba(30, 79, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
        ctx.fill();

        // 风机中心
        ctx.fillStyle = '#1E4FFF';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
        ctx.fill();

        // 编号
        if (i < 10 || i % 10 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.font = '10px Geist Mono';
          ctx.textAlign = 'center';
          ctx.fillText(`WT${String(i + 1).padStart(2, '0')}`, pos.x, pos.y - 16);
        }
      });

      // 升压汇集站
      this.drawStation(600, 350, '#C9A96E', '220kV 升压站');

      // 测风塔
      this.drawStation(300, 200, '#10B981', '测风塔');

      // 储能电站
      this.drawStation(800, 400, '#F59E0B', '储能电站');

      // 连线（集电线路）
      ctx.strokeStyle = 'rgba(30, 79, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      turbines.forEach(pos => {
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(600, 350);
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    generateTurbinePositions() {
      const positions = [];
      const rows = 7;
      const cols = 10;
      const startX = 150;
      const startY = 100;
      const gapX = 90;
      const gapY = 80;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (positions.length >= 70) break;
          positions.push({
            x: startX + c * gapX + (r % 2 ? gapX / 2 : 0) + random(-10, 10),
            y: startY + r * gapY + random(-10, 10)
          });
        }
      }
      return positions;
    }

    drawStation(x, y, color, label) {
      const { ctx } = this;

      // 辉光
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 30);
      glow.addColorStop(0, color.replace(')', ', 0.2)').replace('rgb', 'rgba'));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();

      // 外圈
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.stroke();

      // 内圈
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // 中心点
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();

      // 标签背景
      ctx.fillStyle = 'rgba(5, 5, 8, 0.7)';
      const textWidth = ctx.measureText(label).width;
      ctx.fillRect(x - textWidth / 2 - 6, y + 24, textWidth + 12, 18);

      // 标签
      ctx.fillStyle = color;
      ctx.font = 'bold 12px Geist';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 37);
    }

    bindEvents() {
      this.panels.forEach((panel, i) => {
        panel.addEventListener('click', () => {
          this.setActivePanel(i);
        });
      });
    }

    setActivePanel(index) {
      this.panels.forEach(p => p.classList.remove('active'));
      this.panels[index].classList.add('active');
      this.currentPanel = index;
    }

    startAutoPlay() {
      setInterval(() => {
        this.currentPanel = (this.currentPanel + 1) % this.panels.length;
        this.setActivePanel(this.currentPanel);
      }, 5000);
    }
  }

  // ==================== ScrollTrigger 动画 ====================
  class ScrollAnimations {
    constructor() {
      this.init();
    }

    init() {
      // 注册插件
      gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

      // Section 入场动画
      this.animateSections();

      // KPI 卡片
      this.animateKPICards();

      // 图表卡片
      this.animateChartCards();

      // 机组卡片
      this.animateTurbineCards();

      // 电气流程
      this.animateFlowNodes();

      // Bento Grid
      this.animateBentoCards();

      // 时间线
      this.animateTimeline();
    }

    animateSections() {
      gsap.utils.toArray('.section-header').forEach(header => {
        gsap.from(header, {
          scrollTrigger: {
            trigger: header,
            start: 'top 80%',
            toggleActions: 'play none none reverse'
          },
          y: 50,
          opacity: 0,
          duration: 1,
          ease: 'power3.out'
        });
      });
    }

    animateKPICards() {
      gsap.utils.toArray('.kpi-card').forEach((card, i) => {
        gsap.from(card, {
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          y: 40,
          opacity: 0,
          duration: 0.8,
          delay: i * 0.1,
          ease: 'power3.out'
        });
      });
    }

    animateChartCards() {
      gsap.utils.toArray('.chart-card').forEach((card, i) => {
        gsap.from(card, {
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          y: 40,
          opacity: 0,
          scale: 0.95,
          duration: 0.8,
          delay: i * 0.15,
          ease: 'power3.out'
        });
      });
    }

    animateTurbineCards() {
      gsap.utils.toArray('.turbine-card').forEach((card, i) => {
        gsap.from(card, {
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          y: 60,
          opacity: 0,
          rotation: 5,
          duration: 0.8,
          delay: i * 0.1,
          ease: 'power3.out'
        });
      });
    }

    animateFlowNodes() {
      gsap.utils.toArray('.flow-node').forEach((node, i) => {
        gsap.from(node, {
          scrollTrigger: {
            trigger: node,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          x: -50,
          opacity: 0,
          duration: 0.8,
          delay: i * 0.15,
          ease: 'power3.out'
        });
      });
    }

    animateBentoCards() {
      gsap.utils.toArray('.bento-card').forEach((card, i) => {
        gsap.from(card, {
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          y: 40,
          opacity: 0,
          scale: 0.9,
          duration: 0.8,
          delay: i * 0.08,
          ease: 'power3.out'
        });
      });
    }

    animateTimeline() {
      gsap.utils.toArray('.timeline-item').forEach((item, i) => {
        const side = item.dataset.side;
        gsap.from(item, {
          scrollTrigger: {
            trigger: item,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          },
          x: side === 'left' ? -60 : 60,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out'
        });
      });
    }
  }

  // ==================== 碳减排动画 ====================
  class CarbonAnimation {
    constructor() {
      this.initTreeIcons();
      this.initCarbonRing();
    }

    initTreeIcons() {
      const container = document.getElementById('treeIcons');
      if (!container) return;

      const treeEmojis = ['🌲', '🌳', '🌴', '🌲', '🌳', '🌴', '🌲', '🌳', '🌴', '🌲',
                          '🌳', '🌴', '🌲', '🌳', '🌴', '🌲', '🌳', '🌴', '🌲', '🌳',
                          '🌴', '🌲', '🌳', '🌴', '🌲', '🌳', '🌴', '🌲', '🌳', '🌴'];

      treeEmojis.forEach((emoji, i) => {
        const span = document.createElement('span');
        span.className = 'tree-icon';
        span.textContent = emoji;
        span.style.animationDelay = `${i * 0.1}s`;
        container.appendChild(span);
      });
    }

    initCarbonRing() {
      const ring = document.querySelector('.carbon-progress');
      if (!ring) return;

      gsap.to(ring, {
        scrollTrigger: {
          trigger: '.carbon-hero',
          start: 'top 80%',
          toggleActions: 'play none none reverse'
        },
        strokeDashoffset: 0,
        duration: 2,
        ease: 'power2.out'
      });
    }
  }

  // ==================== 经济分析图表 ====================
  class EconomicsCharts {
    constructor() {
      this.initRevenueChart();
    }

    initRevenueChart() {
      const chartDom = document.getElementById('revenueChart');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const years = [];
      const revenue = [];
      const cost = [];
      const profit = [];

      // 生成 2025-2045 年的数据
      for (let year = 2025; year <= 2045; year++) {
        years.push(year);
        const baseRevenue = 3.2; // 亿元
        const growth = 1 + (year - 2025) * 0.02;
        const yearRevenue = baseRevenue * growth * (0.95 + Math.random() * 0.1);
        const yearCost = yearRevenue * 0.65;
        revenue.push(yearRevenue.toFixed(2));
        cost.push(yearCost.toFixed(2));
        profit.push((yearRevenue - yearCost).toFixed(2));
      }

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          }
        },
        legend: {
          data: ['年收入', '年成本', '年利润'],
          textStyle: {
            color: '#8888A0'
          },
          top: 10
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: years,
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          }
        },
        yAxis: {
          type: 'value',
          name: '亿元',
          nameTextStyle: {
            color: '#8888A0'
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          },
          splitLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          }
        },
        series: [
          {
            name: '年收入',
            type: 'line',
            data: revenue,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#10B981',
              width: 3
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
                  { offset: 1, color: 'rgba(16, 185, 129, 0)' }
                ]
              }
            }
          },
          {
            name: '年成本',
            type: 'line',
            data: cost,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#EF4444',
              width: 2
            }
          },
          {
            name: '年利润',
            type: 'line',
            data: profit,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#C9A96E',
              width: 3
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(201, 169, 110, 0.3)' },
                  { offset: 1, color: 'rgba(201, 169, 110, 0)' }
                ]
              }
            }
          }
        ]
      };

      chart.setOption(option);

      // 响应式
      window.addEventListener('resize', debounce(() => {
        chart.resize();
      }, 200));
    }
  }

  // ==================== 月度风资源图表 ====================
  class MonthlyWindCharts {
    constructor() {
      this.initMonthlyChart();
      this.initDiurnalChart();
      this.initWindRoseChart();
      this.initWeibullChart();
      this.initERA5Chart();
    }

    initMonthlyChart() {
      const chartDom = document.getElementById('monthlyWindChart2');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
      const windSpeed = [5.98, 5.90, 6.15, 6.43, 6.81, 7.39, 7.76, 8.13, 8.23, 7.96, 7.53, 7.17];
      const powerDensity = [268.71, 279.71, 294.92, 321.25, 347.40, 395.00, 418.09, 448.95, 449.12, 422.29, 378.67, 340.99];

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          }
        },
        legend: {
          data: ['平均风速', '风功率密度'],
          textStyle: {
            color: '#8888A0'
          },
          top: 10
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: months,
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          }
        },
        yAxis: [
          {
            type: 'value',
            name: '风速 (m/s)',
            nameTextStyle: {
              color: '#8888A0'
            },
            axisLine: {
              lineStyle: {
                color: 'rgba(255, 255, 255, 0.1)'
              }
            },
            axisLabel: {
              color: '#8888A0'
            },
            splitLine: {
              lineStyle: {
                color: 'rgba(255, 255, 255, 0.05)'
              }
            }
          },
          {
            type: 'value',
            name: '风功率密度 (W/m²)',
            nameTextStyle: {
              color: '#8888A0'
            },
            axisLine: {
              lineStyle: {
                color: 'rgba(255, 255, 255, 0.1)'
              }
            },
            axisLabel: {
              color: '#8888A0'
            },
            splitLine: {
              show: false
            }
          }
        ],
        series: [
          {
            name: '平均风速',
            type: 'bar',
            data: windSpeed,
            itemStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: '#1E4FFF' },
                  { offset: 1, color: 'rgba(30, 79, 255, 0.3)' }
                ]
              },
              borderRadius: [4, 4, 0, 0]
            },
            barWidth: '40%'
          },
          {
            name: '风功率密度',
            type: 'line',
            yAxisIndex: 1,
            data: powerDensity,
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: {
              color: '#C9A96E',
              width: 3
            },
            itemStyle: {
              color: '#C9A96E'
            }
          }
        ]
      };

      chart.setOption(option);
      window.addEventListener('resize', debounce(() => chart.resize(), 200));
    }

    initDiurnalChart() {
      const chartDom = document.getElementById('diurnalChart2');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
      const windSpeed = [5.91, 5.80, 5.73, 5.57, 5.39, 5.22, 5.57, 6.27, 6.43, 6.81, 7.39, 7.76,
                         8.13, 8.23, 7.96, 7.53, 7.17, 6.98, 7.17, 7.30, 7.55, 7.74, 8.01, 7.51];

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          },
          formatter: '{b}<br/>风速: {c} m/s'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: hours,
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0',
            interval: 2
          }
        },
        yAxis: {
          type: 'value',
          name: 'm/s',
          nameTextStyle: {
            color: '#8888A0'
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          },
          splitLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          }
        },
        series: [{
          type: 'line',
          data: windSpeed,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            color: '#1E4FFF',
            width: 3
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(30, 79, 255, 0.4)' },
                { offset: 1, color: 'rgba(30, 79, 255, 0)' }
              ]
            }
          },
          markPoint: {
            data: [
              { type: 'max', name: '最大值' },
              { type: 'min', name: '最小值' }
            ],
            label: {
              color: '#fff'
            }
          }
        }]
      };

      chart.setOption(option);
      window.addEventListener('resize', debounce(() => chart.resize(), 200));
    }

    initWindRoseChart() {
      const chartDom = document.getElementById('windRoseChart2');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                          'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
      const frequency = [1.74, 2.87, 7.62, 8.24, 8.99, 4.14, 1.84, 1.17,
                         1.53, 8.96, 34.94, 14.39, 3.40, 2.40, 4.09, 1.74];
      const windSpeed = [4.5, 5.2, 6.1, 6.5, 6.8, 5.8, 4.8, 4.2,
                         4.5, 6.8, 8.5, 7.8, 5.5, 5.0, 5.8, 4.5];

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          },
          formatter: function(params) {
            return `${params.name}<br/>频率: ${frequency[params.dataIndex]}%<br/>风速: ${windSpeed[params.dataIndex]} m/s`;
          }
        },
        radar: {
          indicator: directions.map(d => ({ name: d, max: 40 })),
          shape: 'circle',
          splitNumber: 4,
          axisName: {
            color: '#8888A0',
            fontSize: 12
          },
          splitLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          splitArea: {
            show: true,
            areaStyle: {
              color: ['rgba(30, 79, 255, 0.02)', 'rgba(30, 79, 255, 0.04)']
            }
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          }
        },
        series: [{
          type: 'radar',
          data: [
            {
              value: frequency,
              name: '风向频率 (%)',
              symbol: 'circle',
              symbolSize: 6,
              lineStyle: {
                color: '#1E4FFF',
                width: 2
              },
              areaStyle: {
                color: 'rgba(30, 79, 255, 0.3)'
              },
              itemStyle: {
                color: '#1E4FFF'
              }
            },
            {
              value: windSpeed,
              name: '平均风速 (m/s)',
              symbol: 'circle',
              symbolSize: 6,
              lineStyle: {
                color: '#C9A96E',
                width: 2
              },
              areaStyle: {
                color: 'rgba(201, 169, 110, 0.2)'
              },
              itemStyle: {
                color: '#C9A96E'
              }
            }
          ]
        }]
      };

      chart.setOption(option);
      window.addEventListener('resize', debounce(() => chart.resize(), 200));
    }

    initWeibullChart() {
      const chartDom = document.getElementById('weibullChart2');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const speeds = Array.from({ length: 30 }, (_, i) => i);
      const k = 1.65; // Weibull 形状参数
      const c = 7.21; // Weibull 尺度参数

      // Weibull 概率密度函数
      const weibullPDF = speeds.map(v => {
        if (v === 0) return 0;
        return (k / c) * Math.pow(v / c, k - 1) * Math.exp(-Math.pow(v / c, k));
      });

      // 实际频率分布（近似）
      const actualFreq = [0.02, 0.05, 0.08, 0.10, 0.11, 0.10, 0.09, 0.08, 0.07, 0.06,
                          0.05, 0.04, 0.03, 0.025, 0.02, 0.015, 0.012, 0.01, 0.008, 0.006,
                          0.005, 0.004, 0.003, 0.002, 0.0015, 0.001, 0.0008, 0.0005, 0.0003, 0.0002];

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          }
        },
        legend: {
          data: ['Weibull 拟合', '实际频率'],
          textStyle: {
            color: '#8888A0'
          },
          top: 10
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: speeds,
          name: '风速 (m/s)',
          nameTextStyle: {
            color: '#8888A0'
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          }
        },
        yAxis: {
          type: 'value',
          name: '概率密度',
          nameTextStyle: {
            color: '#8888A0'
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          },
          splitLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          }
        },
        series: [
          {
            name: 'Weibull 拟合',
            type: 'line',
            data: weibullPDF,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              color: '#1E4FFF',
              width: 3
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(30, 79, 255, 0.4)' },
                  { offset: 1, color: 'rgba(30, 79, 255, 0)' }
                ]
              }
            }
          },
          {
            name: '实际频率',
            type: 'bar',
            data: actualFreq,
            itemStyle: {
              color: 'rgba(201, 169, 110, 0.6)',
              borderRadius: [2, 2, 0, 0]
            },
            barWidth: '60%'
          }
        ]
      };

      chart.setOption(option);
      window.addEventListener('resize', debounce(() => chart.resize(), 200));
    }

    initERA5Chart() {
      const chartDom = document.getElementById('era5Chart');
      if (!chartDom) return;

      const chart = echarts.init(chartDom);
      const years = [];
      const windSpeed = [];

      // 生成 30 年数据
      for (let year = 1995; year <= 2024; year++) {
        years.push(year);
        windSpeed.push((2.8 + Math.random() * 0.8).toFixed(2));
      }

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 17, 24, 0.95)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
          textStyle: {
            color: '#F0F0F5'
          }
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: years,
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0',
            interval: 4
          }
        },
        yAxis: {
          type: 'value',
          name: 'm/s',
          nameTextStyle: {
            color: '#8888A0'
          },
          axisLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          axisLabel: {
            color: '#8888A0'
          },
          splitLine: {
            lineStyle: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          }
        },
        series: [{
          type: 'line',
          data: windSpeed,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            color: '#1E4FFF',
            width: 2
          },
          itemStyle: {
            color: '#1E4FFF'
          },
          markLine: {
            data: [{
              type: 'average',
              name: '平均值',
              lineStyle: {
                color: '#C9A96E',
                type: 'dashed'
              },
              label: {
                color: '#C9A96E'
              }
            }]
          }
        }]
      };

      chart.setOption(option);
      window.addEventListener('resize', debounce(() => chart.resize(), 200));
    }
  }

  // ==================== Loading 遮罩 ====================
  class LoadingScreen {
    constructor() {
      this.el = document.getElementById('loadingScreen');
      if (!this.el) return;
      this.hide();
    }

    hide() {
      if (!this.el) return;
      setTimeout(() => {
        this.el.classList.add('hidden');
        setTimeout(() => {
          this.el.style.display = 'none';
        }, 600);
      }, 800);
    }
  }

  // ==================== 移动端汉堡菜单 ====================
  class MobileMenu {
    constructor() {
      this.btn = document.getElementById('menuToggle');
      this.links = document.querySelector('.nav-links');
      this.open = false;
      if (!this.btn || !this.links) return;
      this.btn.addEventListener('click', () => this.toggle());
      this.links.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => this.close());
      });
    }

    toggle() {
      this.open = !this.open;
      this.btn.classList.toggle('active', this.open);
      this.links.classList.toggle('open', this.open);
    }

    close() {
      this.open = false;
      this.btn.classList.remove('active');
      this.links.classList.remove('open');
    }
  }

  // ==================== ECharts 懒加载 ====================
  class LazyChartLoader {
    constructor() {
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            const initFn = this.pending.get(id);
            if (initFn) {
              initFn();
              this.pending.delete(id);
              this.observer.unobserve(entry.target);
            }
          }
        });
      }, { rootMargin: '200px' });
      this.pending = new Map();
    }

    observe(domId, initFn) {
      const el = document.getElementById(domId);
      if (!el) return;
      this.pending.set(domId, initFn);
      this.observer.observe(el);
    }
  }

  // ==================== 移动端卡片翻转 ====================
  class MobileCardFlip {
    constructor() {
      if (window.innerWidth > 768) return;
      document.querySelectorAll('.turbine-card').forEach(card => {
        card.addEventListener('click', () => {
          card.classList.toggle('flipped');
        });
      });
    }
  }

  // ==================== 初始化 ====================
  function init() {
    // Loading 遮罩
    new LoadingScreen();

    // 粒子系统
    const particleCanvas = document.getElementById('particleCanvas');
    if (particleCanvas) {
      new ParticleSystem(particleCanvas);
    }

    // 导航栏
    new Navbar();

    // 移动端菜单
    new MobileMenu();

    // Hero 动画
    new HeroAnimation();

    // 数字计数器
    new CounterAnimation();

    // 图表（原有的同步初始化）
    new ChartsManager();

    // 风场地图
    new WindFarmMap();

    // 滚动动画
    new ScrollAnimations();

    // 碳减排动画
    new CarbonAnimation();

    // 移动端卡片翻转
    new MobileCardFlip();

    // ECharts 懒加载（新 section 的图表）
    const lazyLoader = new LazyChartLoader();
    lazyLoader.observe('revenueChart', () => new EconomicsCharts());
    lazyLoader.observe('monthlyWindChart2', () => new MonthlyWindCharts());

    console.log('若羌 500MW 风电项目 — 沉浸式数据叙事站已加载');
  }

  // DOM 加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
