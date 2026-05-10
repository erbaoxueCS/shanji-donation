/* ============================================
   善集 - 募捐赞助网站 全局脚本
   ============================================ */

// ---------- 数据存储 ----------
const DB_KEY = 'shangi_donations';

function getDonations() {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || [];
  } catch {
    return [];
  }
}

function saveDonation(record) {
  const donations = getDonations();
  donations.unshift(record);
  localStorage.setItem(DB_KEY, JSON.stringify(donations));
  return donations;
}

// ---------- 导航栏滚动效果 ----------
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  });

  // 高亮当前页面链接
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === 'index.html' && (href === './' || href === 'index.html'))) {
      link.classList.add('active');
    }
  });
}

// ---------- 移动端菜单 ----------
function initMobileMenu() {
  const btn = document.querySelector('.mobile-menu-btn');
  const menu = document.querySelector('.mobile-menu');
  const overlay = document.querySelector('.mobile-overlay');
  if (!btn || !menu || !overlay) return;

  btn.addEventListener('click', () => {
    menu.classList.add('open');
    overlay.classList.add('open');
  });

  const close = () => {
    menu.classList.remove('open');
    overlay.classList.remove('open');
  };

  overlay.addEventListener('click', close);
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
}

// ---------- 滚动动画 ----------
function initScrollAnimation() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('.cause-card, .help-card, .story-card, .info-card, .showcase-item')
    .forEach(el => observer.observe(el));
}

// ---------- 统计数字动画 ----------
function animateCount(el, target, duration = 1600) {
  const start = 0;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(start + (target - start) * eased);
    el.textContent = current.toLocaleString();
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

function initStatAnimation() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.dataset.target, 10);
          if (target) {
            animateCount(el, target);
          }
          observer.unobserve(el);
        }
      });
    },
    { threshold: 0.5 }
  );

  document.querySelectorAll('.stat-number[data-target]').forEach(el => observer.observe(el));
}

// ---------- 捐款金额选择 ----------
function initAmountSelector() {
  const buttons = document.querySelectorAll('.amount-btn');
  const customInput = document.querySelector('.amount-custom');
  if (!buttons.length) return;

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      if (customInput) customInput.value = '';
    });
  });

  if (customInput) {
    customInput.addEventListener('focus', () => {
      buttons.forEach(b => b.classList.remove('selected'));
    });
  }
}

// ---------- 捐款提交 ----------
function initDonateForm() {
  const form = document.getElementById('donateForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('donorName')?.value.trim() || '匿名爱心人士';
    const amountBtn = document.querySelector('.amount-btn.selected');
    const amountCustom = document.querySelector('.amount-custom')?.value;
    const amount = amountCustom || (amountBtn ? amountBtn.dataset.amount : '0');
    const cause = document.getElementById('causeSelect')?.value || '通用募捐';
    const message = document.getElementById('donorMessage')?.value.trim() || '';

    const record = {
      id: 'D' + Date.now().toString(36).toUpperCase(),
      donor: name,
      amount: parseFloat(amount),
      cause,
      message,
      time: new Date().toLocaleString('zh-CN'),
      status: 'success',
    };

    saveDonation(record);
    showToast('感谢您的爱心捐赠！善款已记录。');
    form.reset();
    document.querySelectorAll('.amount-btn').forEach(b => b.classList.remove('selected'));
  });
}

// ---------- Toast 通知 ----------
function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ---------- 后台：仪表盘初始化 ----------
function initDashboard() {
  const statsContainer = document.querySelector('.dashboard-stats');
  if (!statsContainer) return;

  const donations = getDonations();
  const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0);
  const totalCount = donations.length;
  const avgAmount = totalCount > 0 ? (totalAmount / totalCount).toFixed(0) : 0;

  // 按日期聚合 (最近7天)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Days.push(d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }));
  }

  const dailyAmounts = last7Days.map(label => {
    const total = donations
      .filter(d => {
        const dDate = d.time.split(' ')[0];
        return dDate.includes(label.replace(/月|日/g, '/').replace(' ', ''));
      })
      .reduce((s, d) => s + d.amount, 0);
    return { label, total };
  });

  // 渲染统计数字
  document.querySelectorAll('.dash-stat .value').forEach(el => {
    if (el.id === 'totalAmount') el.textContent = '¥' + totalAmount.toLocaleString();
    if (el.id === 'totalCount') el.textContent = totalCount;
    if (el.id === 'avgAmount') el.textContent = '¥' + avgAmount;
  });

  // 渲染图表
  const chartPlaceholder = document.querySelector('.chart-placeholder');
  if (chartPlaceholder && dailyAmounts.length > 0) {
    const maxAmount = Math.max(...dailyAmounts.map(d => d.total), 1);
    chartPlaceholder.innerHTML = dailyAmounts
      .map(d => {
        const height = (d.total / maxAmount) * 80 + 5;
        return `<div class="chart-bar" style="height:${height}%">
          <span class="bar-value">¥${d.total}</span>
          <span class="bar-label">${d.label}</span>
        </div>`;
      })
      .join('');
  }

  // 渲染捐款记录表
  const tbody = document.querySelector('.donations-table tbody');
  if (tbody) {
    if (donations.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#999;">暂无捐款记录</td></tr>';
    } else {
      tbody.innerHTML = donations
        .map(
          d => `
        <tr>
          <td>${d.id}</td>
          <td>${d.donor}</td>
          <td>¥${d.amount.toLocaleString()}</td>
          <td>${d.cause}</td>
          <td>${d.time}</td>
          <td><span class="badge-status ${d.status}">${d.status === 'success' ? '已到账' : '处理中'}</span></td>
        </tr>`
        )
        .join('');
    }
  }

  // 按项目分类统计
  const causeStats = {};
  donations.forEach(d => {
    causeStats[d.cause] = (causeStats[d.cause] || 0) + d.amount;
  });
  const causeList = document.getElementById('causeStats');
  if (causeList) {
    causeList.innerHTML = Object.entries(causeStats)
      .map(
        ([cause, total]) =>
          `<div class="info-card">
        <div class="icon">📌</div>
        <h4>${cause}</h4>
        <p>¥${total.toLocaleString()}</p>
      </div>`
      )
      .join('') || '<p style="color:#999;text-align:center;">暂无分类数据</p>';
  }
}

// ---------- 后台：登录 ----------
function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username')?.value;
    const password = document.getElementById('password')?.value;
    const errorEl = document.querySelector('.login-error');

    if (username === 'admin' && password === 'shanji2026') {
      sessionStorage.setItem('admin_logged_in', '1');
      window.location.href = 'dashboard.html';
    } else {
      errorEl.style.display = 'block';
      errorEl.textContent = '账号或密码错误，请重试';
    }
  });
}

function checkAdminAuth() {
  if (window.location.pathname.includes('dashboard')) {
    if (sessionStorage.getItem('admin_logged_in') !== '1') {
      window.location.href = 'login.html';
    }
  }
}

// ---------- 导出报表 ----------
function initExport() {
  const btn = document.getElementById('exportBtn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const donations = getDonations();
    if (donations.length === 0) {
      showToast('暂无数据可导出');
      return;
    }

    const csv = ['编号,捐赠人,金额,项目,时间,状态']
      .concat(
        donations.map(d => `${d.id},${d.donor},${d.amount},${d.cause},${d.time},${d.status}`)
      )
      .join('\n');

    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `捐款报表_${new Date().toLocaleDateString('zh-CN')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('报表已导出');
  });
}

// ---------- 退出登录 ----------
function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    sessionStorage.removeItem('admin_logged_in');
    window.location.href = 'login.html';
  });
}

// ---------- 初始化 ----------
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initMobileMenu();
  initScrollAnimation();
  initStatAnimation();
  initAmountSelector();
  initDonateForm();
  initLogin();
  checkAdminAuth();
  initDashboard();
  initExport();
  initLogout();
});
