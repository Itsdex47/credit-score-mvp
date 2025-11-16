require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users, creditApplications } = require('./database');
const { calculateCreditScore } = require('./creditScoring');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// JWT verification middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Credit Score API is running' });
});

// User Registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, full_name, id_number, phone_number } = req.body;

    // Validation
    if (!email || !password || !full_name || !id_number) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Check if user already exists
    const existingUserByEmail = users.findByEmail(email);
    const existingUserById = users.findByIdNumber(id_number);

    if (existingUserByEmail || existingUserById) {
      return res.status(409).json({ error: 'User with this email or ID number already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = users.create({
      email,
      password: hashedPassword,
      full_name,
      id_number,
      phone_number
    });

    // Generate token
    const token = jwt.sign(
      { userId: newUser.id, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        full_name: newUser.full_name
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('Login attempt:', { email, passwordProvided: !!password });

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = users.findByEmail(email);
    console.log('User found:', !!user);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Comparing password...');
    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    console.log('Password valid:', validPassword);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Password Reset
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, id_number, new_password } = req.body;

    if (!email || !id_number || !new_password) {
      return res.status(400).json({ error: 'Email, ID number, and new password required' });
    }

    // Find user by email and ID number for verification
    const user = users.findByEmail(email);

    if (!user || user.id_number !== id_number) {
      return res.status(401).json({ error: 'Invalid email or ID number' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Update password in database
    const db = require('./database');
    const Database = require('fs');
    const dbData = JSON.parse(Database.readFileSync(require('path').join(__dirname, 'database.json'), 'utf8'));

    const userIndex = dbData.users.findIndex(u => u.id === user.id);
    if (userIndex !== -1) {
      dbData.users[userIndex].password = hashedPassword;
      Database.writeFileSync(require('path').join(__dirname, 'database.json'), JSON.stringify(dbData, null, 2));
    }

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Server error during password reset' });
  }
});

// Get user profile
app.get('/api/user/profile', authenticateToken, (req, res) => {
  try {
    const user = users.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Don't send password
    const { password, ...userWithoutPassword } = user;

    res.json({ user: userWithoutPassword });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit credit application
app.post('/api/credit/apply', authenticateToken, (req, res) => {
  try {
    const applicationData = {
      monthly_income: parseFloat(req.body.monthly_income),
      employment_status: req.body.employment_status,
      employment_duration_months: parseInt(req.body.employment_duration_months),
      rent_or_own: req.body.rent_or_own,
      monthly_expenses: parseFloat(req.body.monthly_expenses),
      existing_debt: parseFloat(req.body.existing_debt) || 0,
      has_bank_account: req.body.has_bank_account ? 1 : 0,
      bank_account_age_months: parseInt(req.body.bank_account_age_months) || 0,
      has_savings: req.body.has_savings ? 1 : 0,
      savings_amount: parseFloat(req.body.savings_amount) || 0,
      utility_payment_history: req.body.utility_payment_history,
      rent_payment_history: req.body.rent_payment_history,
      mobile_money_usage: req.body.mobile_money_usage ? 1 : 0,
      education_level: req.body.education_level,
      dependents: parseInt(req.body.dependents) || 0
    };

    // Validate required fields
    const requiredFields = ['monthly_income', 'employment_status', 'employment_duration_months',
                           'rent_or_own', 'monthly_expenses', 'utility_payment_history',
                           'rent_payment_history', 'education_level'];

    for (const field of requiredFields) {
      if (!applicationData[field] && applicationData[field] !== 0) {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }

    // Calculate credit score
    const scoringResult = calculateCreditScore(applicationData);

    // Save application to database
    const application = creditApplications.create({
      user_id: req.user.userId,
      ...applicationData,
      credit_score: scoringResult.creditScore,
      risk_category: scoringResult.riskCategory,
      approved: scoringResult.approved ? 1 : 0,
      max_loan_amount: scoringResult.maxLoanAmount
    });

    res.status(201).json({
      message: 'Credit application submitted successfully',
      application_id: application.id,
      result: scoringResult
    });
  } catch (error) {
    console.error('Application error:', error);
    res.status(500).json({ error: 'Server error processing application' });
  }
});

// Get user's credit applications
app.get('/api/credit/applications', authenticateToken, (req, res) => {
  try {
    const applications = creditApplications.findByUserId(req.user.userId);
    res.json({ applications });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific application by ID
app.get('/api/credit/applications/:id', authenticateToken, (req, res) => {
  try {
    const application = creditApplications.findById(parseInt(req.params.id), req.user.userId);

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ application });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get credit score summary
app.get('/api/credit/score', authenticateToken, (req, res) => {
  try {
    const latestApplication = creditApplications.getLatestByUserId(req.user.userId);

    if (!latestApplication) {
      return res.status(404).json({ error: 'No credit applications found' });
    }

    res.json({
      score: {
        credit_score: latestApplication.credit_score,
        risk_category: latestApplication.risk_category,
        approved: latestApplication.approved,
        max_loan_amount: latestApplication.max_loan_amount,
        created_at: latestApplication.created_at
      }
    });
  } catch (error) {
    console.error('Get score error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Credit Score API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
