/**
 * Alternative Credit Scoring Algorithm for South African Market
 * This algorithm considers non-traditional factors for underbanked populations
 */

function calculateCreditScore(applicationData) {
  let score = 300; // Base score
  const weights = {
    income: 0.20,
    employment: 0.15,
    expenses: 0.15,
    banking: 0.15,
    paymentHistory: 0.20,
    stability: 0.15
  };

  // 1. Income Assessment (Max: 200 points)
  const incomeScore = calculateIncomeScore(applicationData);
  score += incomeScore * weights.income * 1000;

  // 2. Employment Stability (Max: 150 points)
  const employmentScore = calculateEmploymentScore(applicationData);
  score += employmentScore * weights.employment * 1000;

  // 3. Expense Management (Max: 150 points)
  const expenseScore = calculateExpenseScore(applicationData);
  score += expenseScore * weights.expenses * 1000;

  // 4. Banking Relationship (Max: 150 points)
  const bankingScore = calculateBankingScore(applicationData);
  score += bankingScore * weights.banking * 1000;

  // 5. Alternative Payment History (Max: 200 points)
  const paymentHistoryScore = calculatePaymentHistoryScore(applicationData);
  score += paymentHistoryScore * weights.paymentHistory * 1000;

  // 6. Overall Stability (Max: 150 points)
  const stabilityScore = calculateStabilityScore(applicationData);
  score += stabilityScore * weights.stability * 1000;

  // Normalize to 300-850 range
  score = Math.max(300, Math.min(850, Math.round(score)));

  // Determine risk category
  const riskCategory = determineRiskCategory(score);

  // Calculate max loan amount based on income and score
  const maxLoanAmount = calculateMaxLoanAmount(applicationData, score);

  const breakdown = {
    income: Math.round(incomeScore * weights.income * 1000),
    employment: Math.round(employmentScore * weights.employment * 1000),
    expenses: Math.round(expenseScore * weights.expenses * 1000),
    banking: Math.round(bankingScore * weights.banking * 1000),
    paymentHistory: Math.round(paymentHistoryScore * weights.paymentHistory * 1000),
    stability: Math.round(stabilityScore * weights.stability * 1000)
  };

  // Generate personalized improvement tips
  const improvementTips = generateImprovementTips(applicationData, breakdown, score);

  return {
    creditScore: score,
    riskCategory,
    approved: score >= 450, // Minimum threshold for approval
    maxLoanAmount,
    breakdown,
    improvementTips
  };
}

function calculateIncomeScore(data) {
  const { monthly_income, existing_debt, dependents } = data;

  // Base income score (0-1 scale)
  let score = 0;

  if (monthly_income >= 20000) score = 1.0;
  else if (monthly_income >= 15000) score = 0.9;
  else if (monthly_income >= 10000) score = 0.75;
  else if (monthly_income >= 7500) score = 0.6;
  else if (monthly_income >= 5000) score = 0.45;
  else if (monthly_income >= 3000) score = 0.3;
  else score = 0.15;

  // Adjust for debt-to-income ratio
  const debtToIncome = existing_debt / monthly_income;
  if (debtToIncome > 0.5) score *= 0.6;
  else if (debtToIncome > 0.3) score *= 0.8;
  else if (debtToIncome > 0.1) score *= 0.9;

  // Adjust for dependents
  const dependentPenalty = dependents * 0.05;
  score = Math.max(0, score - dependentPenalty);

  return score;
}

function calculateEmploymentScore(data) {
  const { employment_status, employment_duration_months } = data;
  let score = 0;

  // Employment status weight
  const statusScores = {
    'full-time': 1.0,
    'part-time': 0.7,
    'self-employed': 0.6,
    'contract': 0.65,
    'unemployed': 0.1,
    'student': 0.3,
    'retired': 0.5
  };

  score = statusScores[employment_status] || 0.1;

  // Duration bonus
  if (employment_duration_months >= 36) score *= 1.2;
  else if (employment_duration_months >= 24) score *= 1.1;
  else if (employment_duration_months >= 12) score *= 1.0;
  else if (employment_duration_months >= 6) score *= 0.8;
  else score *= 0.6;

  return Math.min(1, score);
}

function calculateExpenseScore(data) {
  const { monthly_income, monthly_expenses, existing_debt } = data;

  const totalObligations = monthly_expenses + existing_debt;
  const obligationRatio = totalObligations / monthly_income;

  let score = 0;
  if (obligationRatio <= 0.3) score = 1.0;
  else if (obligationRatio <= 0.4) score = 0.85;
  else if (obligationRatio <= 0.5) score = 0.7;
  else if (obligationRatio <= 0.6) score = 0.5;
  else if (obligationRatio <= 0.7) score = 0.3;
  else score = 0.1;

  return score;
}

function calculateBankingScore(data) {
  const { has_bank_account, bank_account_age_months, has_savings, savings_amount, mobile_money_usage } = data;
  let score = 0;

  // Bank account presence
  if (has_bank_account) {
    score += 0.3;

    // Account age
    if (bank_account_age_months >= 24) score += 0.25;
    else if (bank_account_age_months >= 12) score += 0.15;
    else if (bank_account_age_months >= 6) score += 0.1;
  }

  // Savings behavior
  if (has_savings) {
    score += 0.2;
    const savingsRatio = savings_amount / data.monthly_income;
    if (savingsRatio >= 2) score += 0.15;
    else if (savingsRatio >= 1) score += 0.1;
    else if (savingsRatio >= 0.5) score += 0.05;
  }

  // Mobile money usage (alternative banking)
  if (mobile_money_usage) {
    score += 0.1;
  }

  return Math.min(1, score);
}

function calculatePaymentHistoryScore(data) {
  const { utility_payment_history, rent_payment_history } = data;
  let score = 0;

  // Utility payment history
  const utilityScores = {
    'excellent': 0.5,
    'good': 0.4,
    'fair': 0.25,
    'poor': 0.1,
    'none': 0.05
  };
  score += utilityScores[utility_payment_history] || 0;

  // Rent payment history
  const rentScores = {
    'excellent': 0.5,
    'good': 0.4,
    'fair': 0.25,
    'poor': 0.1,
    'none': 0.05
  };
  score += rentScores[rent_payment_history] || 0;

  return score;
}

function calculateStabilityScore(data) {
  const { rent_or_own, education_level, employment_duration_months } = data;
  let score = 0;

  // Housing stability
  if (rent_or_own === 'own') score += 0.4;
  else if (rent_or_own === 'rent') score += 0.25;
  else if (rent_or_own === 'family') score += 0.15;

  // Education level (proxy for future earning potential)
  const educationScores = {
    'postgraduate': 0.35,
    'university': 0.3,
    'diploma': 0.25,
    'matric': 0.2,
    'some-high-school': 0.15,
    'primary': 0.1
  };
  score += educationScores[education_level] || 0.1;

  // Employment duration stability
  if (employment_duration_months >= 36) score += 0.25;
  else if (employment_duration_months >= 24) score += 0.2;
  else if (employment_duration_months >= 12) score += 0.15;
  else score += 0.05;

  return Math.min(1, score);
}

function determineRiskCategory(score) {
  if (score >= 750) return 'Very Low Risk';
  if (score >= 650) return 'Low Risk';
  if (score >= 550) return 'Medium Risk';
  if (score >= 450) return 'High Risk';
  return 'Very High Risk';
}

function calculateMaxLoanAmount(data, creditScore) {
  const { monthly_income, existing_debt, monthly_expenses } = data;

  // Calculate disposable income
  const disposableIncome = monthly_income - monthly_expenses - existing_debt;

  // Maximum monthly payment should be 30% of disposable income
  const maxMonthlyPayment = disposableIncome * 0.3;

  // Assume 12-month loan term for simplicity
  let maxLoan = maxMonthlyPayment * 12;

  // Adjust based on credit score
  if (creditScore >= 750) maxLoan *= 1.5;
  else if (creditScore >= 650) maxLoan *= 1.3;
  else if (creditScore >= 550) maxLoan *= 1.1;
  else if (creditScore >= 450) maxLoan *= 0.9;
  else maxLoan *= 0.5;

  // Cap loan amounts
  maxLoan = Math.min(maxLoan, 50000); // Max R50,000
  maxLoan = Math.max(maxLoan, 500); // Min R500

  return Math.round(maxLoan);
}

function generateImprovementTips(data, breakdown, creditScore) {
  const tips = [];
  const normalizedBreakdown = {
    income: breakdown.income / 200,
    employment: breakdown.employment / 150,
    expenses: breakdown.expenses / 150,
    banking: breakdown.banking / 150,
    paymentHistory: breakdown.paymentHistory / 200,
    stability: breakdown.stability / 150
  };

  // Find weakest areas (below 60% of potential)
  const weakAreas = [];
  for (const [key, value] of Object.entries(normalizedBreakdown)) {
    if (value < 0.6) {
      weakAreas.push({ factor: key, score: value, potential: 1 - value });
    }
  }
  weakAreas.sort((a, b) => b.potential - a.potential);

  // Income improvement tips
  if (normalizedBreakdown.income < 0.6) {
    const debtToIncome = data.existing_debt / data.monthly_income;
    if (debtToIncome > 0.3) {
      tips.push({
        priority: 'high',
        category: 'Income',
        tip: `Reduce your debt payments to below 30% of income (currently ${Math.round(debtToIncome * 100)}%). This could improve your score by ~${Math.round((0.6 - normalizedBreakdown.income) * 200)} points.`,
        impact: Math.round((0.6 - normalizedBreakdown.income) * 200)
      });
    }
    if (data.dependents > 2) {
      tips.push({
        priority: 'medium',
        category: 'Income',
        tip: 'Consider ways to increase your income or reduce dependency ratio to improve your income assessment.',
        impact: 20
      });
    }
  }

  // Employment improvement tips
  if (normalizedBreakdown.employment < 0.7) {
    if (data.employment_duration_months < 12) {
      const monthsNeeded = 12 - data.employment_duration_months;
      tips.push({
        priority: 'high',
        category: 'Employment',
        tip: `Maintain your current employment for ${monthsNeeded} more months to reach the 12-month stability threshold. Potential gain: ~${Math.round((0.7 - normalizedBreakdown.employment) * 150)} points.`,
        impact: Math.round((0.7 - normalizedBreakdown.employment) * 150)
      });
    }
    if (data.employment_status === 'part-time' || data.employment_status === 'contract') {
      tips.push({
        priority: 'medium',
        category: 'Employment',
        tip: 'Transitioning to full-time employment would significantly improve your employment stability score.',
        impact: 30
      });
    }
  }

  // Expense management tips
  if (normalizedBreakdown.expenses < 0.6) {
    const obligationRatio = (data.monthly_expenses + data.existing_debt) / data.monthly_income;
    if (obligationRatio > 0.5) {
      tips.push({
        priority: 'high',
        category: 'Expenses',
        tip: `Reduce monthly obligations to below 50% of income (currently ${Math.round(obligationRatio * 100)}%). Consider budgeting to lower expenses by R${Math.round((obligationRatio - 0.5) * data.monthly_income)}/month.`,
        impact: Math.round((0.6 - normalizedBreakdown.expenses) * 150)
      });
    }
  }

  // Banking relationship tips
  if (normalizedBreakdown.banking < 0.6) {
    if (!data.has_bank_account) {
      tips.push({
        priority: 'high',
        category: 'Banking',
        tip: 'Opening a bank account is the single best step to improve your banking relationship score. Potential gain: up to 45 points.',
        impact: 45
      });
    } else if (data.bank_account_age_months < 12) {
      tips.push({
        priority: 'medium',
        category: 'Banking',
        tip: `Maintain your bank account for ${12 - data.bank_account_age_months} more months to reach 1 year of banking history.`,
        impact: 20
      });
    }
    if (!data.has_savings) {
      tips.push({
        priority: 'high',
        category: 'Banking',
        tip: 'Start a savings habit, even small amounts. Aim to save at least 10% of monthly income. Potential gain: ~30 points.',
        impact: 30
      });
    }
  }

  // Payment history tips
  if (normalizedBreakdown.paymentHistory < 0.6) {
    if (data.utility_payment_history === 'fair' || data.utility_payment_history === 'poor') {
      tips.push({
        priority: 'high',
        category: 'Payment History',
        tip: 'Make all utility payments on time for the next 3 months. This is worth up to 100 points and shows lenders you\'re reliable.',
        impact: 60
      });
    }
    if (data.rent_payment_history === 'fair' || data.rent_payment_history === 'poor') {
      tips.push({
        priority: 'high',
        category: 'Payment History',
        tip: 'Prioritize on-time rent payments. Set up reminders or automatic payments if possible. Worth up to 100 points.',
        impact: 60
      });
    }
    if (data.utility_payment_history === 'none' || data.rent_payment_history === 'none') {
      tips.push({
        priority: 'medium',
        category: 'Payment History',
        tip: 'Consider getting utility bills or rent receipts in your name to build payment history.',
        impact: 40
      });
    }
  }

  // Stability tips
  if (normalizedBreakdown.stability < 0.6) {
    if (data.rent_or_own === 'other' || data.rent_or_own === 'family') {
      tips.push({
        priority: 'low',
        category: 'Stability',
        tip: 'Having formal housing arrangements (renting or owning) improves your stability score.',
        impact: 15
      });
    }
  }

  // General tips if score is already good
  if (creditScore >= 650 && tips.length === 0) {
    tips.push({
      priority: 'low',
      category: 'General',
      tip: 'Your credit profile is strong! Maintain your current financial habits to keep your score healthy.',
      impact: 0
    });
  }

  // Add quick win tip if available
  if (tips.length > 0 && creditScore < 650) {
    tips.unshift({
      priority: 'quick-win',
      category: 'Quick Win',
      tip: `Focus on ${tips[0].category.toLowerCase()} first - it has the highest potential impact on your score.`,
      impact: tips[0].impact
    });
  }

  return tips.slice(0, 5); // Return top 5 tips
}

module.exports = { calculateCreditScore };
