const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.json');

async function createDemoUser() {
  // Load existing database
  let db = {
    users: [],
    creditApplications: [],
    nextUserId: 1,
    nextApplicationId: 1
  };

  if (fs.existsSync(DB_FILE)) {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    db = JSON.parse(data);
  }

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123', 10);

  const demoUser = {
    id: db.nextUserId++,
    email: 'demo@creditscore.co.za',
    password: hashedPassword,
    full_name: 'Demo User',
    id_number: '9001015009087',
    phone_number: '0821234567',
    created_at: new Date().toISOString()
  };

  // Check if demo user already exists
  const existingUser = db.users.find(u => u.email === demoUser.email);
  if (existingUser) {
    console.log('Demo user already exists!');
    console.log('Email: demo@creditscore.co.za');
    console.log('Password: demo123');
    return;
  }

  db.users.push(demoUser);

  // Create a sample credit application for the demo user
  const demoApplication = {
    id: db.nextApplicationId++,
    user_id: demoUser.id,
    monthly_income: 15000,
    employment_status: 'full-time',
    employment_duration_months: 24,
    rent_or_own: 'rent',
    monthly_expenses: 8000,
    existing_debt: 2000,
    has_bank_account: 1,
    bank_account_age_months: 36,
    has_savings: 1,
    savings_amount: 5000,
    utility_payment_history: 'good',
    rent_payment_history: 'excellent',
    mobile_money_usage: 1,
    education_level: 'university',
    dependents: 1,
    credit_score: 672,
    risk_category: 'Low Risk',
    approved: 1,
    max_loan_amount: 18500,
    created_at: new Date().toISOString()
  };

  db.creditApplications.push(demoApplication);

  // Save database
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

  console.log('✓ Demo user created successfully!');
  console.log('\nLogin Credentials:');
  console.log('==================');
  console.log('Email: demo@creditscore.co.za');
  console.log('Password: demo123');
  console.log('\nThe demo user already has a credit application with a score of 672 (Low Risk)');
}

createDemoUser().catch(console.error);
