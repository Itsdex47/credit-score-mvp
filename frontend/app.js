// Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// State
let currentUser = null;
let authToken = null;

// DOM Elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const applicationSection = document.getElementById('application-section');
const resultSection = document.getElementById('result-section');
const mainNav = document.getElementById('main-nav');
const loading = document.getElementById('loading');
const messageToast = document.getElementById('message-toast');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Check for stored auth token
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('currentUser');

    if (storedToken && storedUser) {
        authToken = storedToken;
        currentUser = JSON.parse(storedUser);
        showDashboard();
        loadUserScore();
    }

    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Auth tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchAuthTab(tab);
        });
    });

    // Forms
    document.getElementById('login').addEventListener('submit', handleLogin);
    document.getElementById('register').addEventListener('submit', handleRegister);
    document.getElementById('credit-application').addEventListener('submit', handleCreditApplication);
    document.getElementById('password-reset').addEventListener('submit', handlePasswordReset);

    // Buttons
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('new-application-btn').addEventListener('click', showApplicationForm);
    document.getElementById('view-history-btn').addEventListener('click', toggleHistory);
    document.getElementById('cancel-application').addEventListener('click', () => {
        showDashboard();
        loadUserScore();
    });
    document.getElementById('back-to-dashboard').addEventListener('click', () => {
        showDashboard();
        loadUserScore();
    });
    document.getElementById('forgot-password-link').addEventListener('click', (e) => {
        e.preventDefault();
        showPasswordResetForm();
    });
    document.getElementById('back-to-login-link').addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthTab('login');
    });

    // Conditional form fields
    document.getElementById('has-bank-account').addEventListener('change', (e) => {
        document.getElementById('bank-age-group').style.display = e.target.checked ? 'block' : 'none';
    });

    document.getElementById('has-savings').addEventListener('change', (e) => {
        document.getElementById('savings-group').style.display = e.target.checked ? 'block' : 'none';
    });
}

function showPasswordResetForm() {
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    document.getElementById('reset-form').classList.add('active');
}

// UI Navigation
function switchAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));

    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}-form`).classList.add('active');
}

function showSection(section) {
    [authSection, dashboardSection, applicationSection, resultSection].forEach(s => {
        s.style.display = 'none';
    });
    section.style.display = 'block';
}

function showDashboard() {
    showSection(dashboardSection);
    mainNav.style.display = 'flex';
    document.getElementById('user-name').textContent = currentUser?.full_name || 'User';
    document.getElementById('history-section').style.display = 'none';
}

function showApplicationForm() {
    showSection(applicationSection);
    document.getElementById('credit-application').reset();
}

function showResults(result) {
    showSection(resultSection);

    document.getElementById('result-score').textContent = result.creditScore;
    document.getElementById('result-risk').textContent = result.riskCategory;
    document.getElementById('result-approved').textContent = result.approved ? 'APPROVED' : 'NEEDS REVIEW';
    document.getElementById('result-approved').className = result.approved ? 'value status-approved' : 'value status-rejected';
    document.getElementById('result-max-loan').textContent = `R ${result.maxLoanAmount.toLocaleString()}`;

    // Show enhanced breakdown if available
    if (result.breakdown) {
        const maxScores = { income: 200, employment: 150, expenses: 150, banking: 150, paymentHistory: 200, stability: 150 };
        const icons = { income: '💰', employment: '💼', expenses: '📊', banking: '🏦', paymentHistory: '📅', stability: '🏠' };
        const descriptions = {
            income: 'Monthly income, debt ratio, and dependents',
            employment: 'Job status and duration',
            expenses: 'Monthly obligations vs income',
            banking: 'Account history and savings',
            paymentHistory: 'Utility and rent payments',
            stability: 'Housing and education'
        };

        const breakdownHtml = Object.entries(result.breakdown)
            .map(([key, value]) => {
                const maxScore = maxScores[key];
                const percentage = Math.round((value / maxScore) * 100);
                const rating = percentage >= 80 ? 'excellent' : percentage >= 60 ? 'good' : percentage >= 40 ? 'fair' : 'poor';

                return `
                    <div class="breakdown-item">
                        <div class="breakdown-label">
                            <div class="breakdown-icon" style="background: ${getIconColor(rating)}">
                                ${icons[key]}
                            </div>
                            <div class="breakdown-text">
                                <div class="breakdown-category">${formatBreakdownLabel(key)}</div>
                                <div class="breakdown-description">${descriptions[key]}</div>
                            </div>
                        </div>
                        <div class="breakdown-score">
                            <div class="breakdown-points">${value}</div>
                            <div class="breakdown-percentage">${percentage}%</div>
                        </div>
                        <div class="breakdown-bar">
                            <div class="breakdown-bar-fill ${rating}" style="width: ${percentage}%"></div>
                        </div>
                    </div>
                `;
            }).join('');

        document.getElementById('breakdown-details').innerHTML = breakdownHtml;
        document.getElementById('score-breakdown').style.display = 'block';
    }

    // Show improvement tips if available
    if (result.improvementTips && result.improvementTips.length > 0) {
        const tipsHtml = result.improvementTips.map(tip => `
            <div class="tip-item priority-${tip.priority}">
                <div class="tip-header">
                    <span class="tip-category">${tip.category}</span>
                    ${tip.impact > 0 ? `<span class="tip-impact">+${tip.impact} pts</span>` : ''}
                </div>
                <div class="tip-text">${tip.tip}</div>
            </div>
        `).join('');

        document.getElementById('tips-list').innerHTML = tipsHtml;
        document.getElementById('improvement-tips').style.display = 'block';
    } else {
        document.getElementById('improvement-tips').style.display = 'none';
    }
}

function getIconColor(rating) {
    const colors = {
        excellent: '#10b981',
        good: '#10b981',
        fair: '#f59e0b',
        poor: '#ef4444'
    };
    return colors[rating] + '22'; // Add transparency
}

function toggleHistory() {
    const historySection = document.getElementById('history-section');
    if (historySection.style.display === 'none') {
        loadApplicationHistory();
        historySection.style.display = 'block';
    } else {
        historySection.style.display = 'none';
    }
}

// API Calls
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }

        authToken = data.token;
        currentUser = data.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        showMessage('Login successful!', 'success');
        showDashboard();
        loadUserScore();
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(e) {
    e.preventDefault();

    const userData = {
        full_name: document.getElementById('reg-fullname').value,
        id_number: document.getElementById('reg-id').value,
        phone_number: document.getElementById('reg-phone').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value
    };

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Registration failed');
        }

        authToken = data.token;
        currentUser = data.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        showMessage('Registration successful!', 'success');
        showDashboard();
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function handleCreditApplication(e) {
    e.preventDefault();

    const applicationData = {
        monthly_income: document.getElementById('monthly-income').value,
        employment_status: document.getElementById('employment-status').value,
        employment_duration_months: document.getElementById('employment-duration').value,
        rent_or_own: document.getElementById('rent-or-own').value,
        monthly_expenses: document.getElementById('monthly-expenses').value,
        existing_debt: document.getElementById('existing-debt').value,
        has_bank_account: document.getElementById('has-bank-account').checked,
        bank_account_age_months: document.getElementById('bank-account-age').value,
        has_savings: document.getElementById('has-savings').checked,
        savings_amount: document.getElementById('savings-amount').value,
        mobile_money_usage: document.getElementById('mobile-money').checked,
        utility_payment_history: document.getElementById('utility-payment').value,
        rent_payment_history: document.getElementById('rent-payment').value,
        education_level: document.getElementById('education-level').value,
        dependents: document.getElementById('dependents').value
    };

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/credit/apply`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(applicationData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Application submission failed');
        }

        showMessage('Application submitted successfully!', 'success');
        showResults(data.result);
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function loadUserScore() {
    try {
        const response = await fetch(`${API_BASE_URL}/credit/score`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayScore(data.score);
            loadFinancialHealthData(); // Also load financial health
        } else {
            // No score yet
            document.getElementById('score-display').style.display = 'none';
            document.getElementById('financial-health').style.display = 'none';
        }
    } catch (error) {
        console.error('Error loading score:', error);
        document.getElementById('score-display').style.display = 'none';
        document.getElementById('financial-health').style.display = 'none';
    }
}

async function loadApplicationHistory() {
    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/credit/applications`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to load history');
        }

        displayApplicationHistory(data.applications);
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

function displayScore(score) {
    const scoreDisplay = document.getElementById('score-display');
    scoreDisplay.style.display = 'block';

    document.getElementById('score-value').textContent = score.credit_score;
    document.getElementById('risk-category').textContent = score.risk_category;
    document.getElementById('approval-status').textContent = score.approved ? 'APPROVED' : 'NEEDS REVIEW';
    document.getElementById('approval-status').className = score.approved ? 'status-approved' : 'status-rejected';
    document.getElementById('max-loan').textContent = `R ${score.max_loan_amount.toLocaleString()}`;
    document.getElementById('last-updated').textContent = new Date(score.created_at).toLocaleDateString();
}

async function displayFinancialHealth(applicationData) {
    const financialHealthCard = document.getElementById('financial-health');

    // Calculate metrics
    const income = parseFloat(applicationData.monthly_income);
    const debt = parseFloat(applicationData.existing_debt) || 0;
    const expenses = parseFloat(applicationData.monthly_expenses);
    const savings = parseFloat(applicationData.savings_amount) || 0;

    const dti = debt / income;
    const disposableIncome = income - expenses - debt;
    const savingsRate = savings / income;

    // Display debt-to-income ratio
    const dtiPercentage = Math.min(Math.round(dti * 100), 100);
    document.getElementById('dti-fill').style.width = `${dtiPercentage}%`;
    document.getElementById('dti-value').textContent = `${dtiPercentage}%`;

    // Display disposable income
    document.getElementById('disposable-income').textContent = `R ${disposableIncome.toLocaleString()}`;

    // Display savings rate
    const savingsPercentage = Math.min(Math.round(savingsRate * 100), 100);
    document.getElementById('savings-fill').style.width = `${savingsPercentage}%`;
    document.getElementById('savings-rate').textContent = `${savingsPercentage}% of income`;

    financialHealthCard.style.display = 'block';
}

async function loadFinancialHealthData() {
    try {
        const response = await fetch(`${API_BASE_URL}/credit/applications`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const data = await response.json();

        if (response.ok && data.applications && data.applications.length > 0) {
            // Get the most recent application
            const latestApp = data.applications[0];
            displayFinancialHealth(latestApp);
        }
    } catch (error) {
        console.error('Error loading financial health:', error);
    }
}

function displayApplicationHistory(applications) {
    const listContainer = document.getElementById('applications-list');

    if (applications.length === 0) {
        listContainer.innerHTML = '<p>No applications yet.</p>';
        return;
    }

    const html = applications.map(app => `
        <div class="application-item ${app.approved ? 'approved' : 'rejected'}">
            <div class="app-header">
                <div class="app-score">${app.credit_score}</div>
                <div class="app-status ${app.approved ? 'status-approved' : 'status-rejected'}">
                    ${app.approved ? 'APPROVED' : 'NEEDS REVIEW'}
                </div>
            </div>
            <div class="app-details">
                <div class="app-detail-item">
                    <span class="label">Risk Category</span>
                    <span class="value">${app.risk_category}</span>
                </div>
                <div class="app-detail-item">
                    <span class="label">Max Loan</span>
                    <span class="value">R ${app.max_loan_amount.toLocaleString()}</span>
                </div>
                <div class="app-detail-item">
                    <span class="label">Monthly Income</span>
                    <span class="value">R ${app.monthly_income.toLocaleString()}</span>
                </div>
                <div class="app-detail-item">
                    <span class="label">Date</span>
                    <span class="value">${new Date(app.created_at).toLocaleDateString()}</span>
                </div>
            </div>
        </div>
    `).join('');

    listContainer.innerHTML = html;
}

function handleLogout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');

    mainNav.style.display = 'none';
    showSection(authSection);
    showMessage('Logged out successfully', 'success');
}

// Utility Functions
function showLoading(show) {
    loading.style.display = show ? 'flex' : 'none';
}

function showMessage(message, type = 'info') {
    messageToast.textContent = message;
    messageToast.className = `toast ${type} show`;

    setTimeout(() => {
        messageToast.classList.remove('show');
    }, 3000);
}

function formatBreakdownLabel(key) {
    const labels = {
        income: 'Income Assessment',
        employment: 'Employment Stability',
        expenses: 'Expense Management',
        banking: 'Banking Relationship',
        paymentHistory: 'Payment History',
        stability: 'Overall Stability'
    };
    return labels[key] || key;
}

async function handlePasswordReset(e) {
    e.preventDefault();

    const email = document.getElementById('reset-email').value;
    const idNumber = document.getElementById('reset-id').value;
    const newPassword = document.getElementById('reset-new-password').value;
    const confirmPassword = document.getElementById('reset-confirm-password').value;

    if (newPassword !== confirmPassword) {
        showMessage('Passwords do not match', 'error');
        return;
    }

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, id_number: idNumber, new_password: newPassword })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Password reset failed');
        }

        showMessage('Password reset successful! Please login', 'success');
        switchAuthTab('login');
        document.getElementById('password-reset').reset();
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        showLoading(false);
    }
}
