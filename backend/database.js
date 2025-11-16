const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.json');

// Initialize database structure
let db = {
  users: [],
  creditApplications: [],
  nextUserId: 1,
  nextApplicationId: 1
};

// Load database from file if it exists
if (fs.existsSync(DB_FILE)) {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    db = JSON.parse(data);
    console.log('Database loaded from file');
  } catch (error) {
    console.error('Error loading database:', error);
    console.log('Starting with fresh database');
  }
} else {
  console.log('Creating new database');
  saveDatabase();
}

// Save database to file
function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error('Error saving database:', error);
  }
}

// User operations
const users = {
  create: (userData) => {
    const user = {
      id: db.nextUserId++,
      ...userData,
      created_at: new Date().toISOString()
    };
    db.users.push(user);
    saveDatabase();
    return user;
  },

  findByEmail: (email) => {
    return db.users.find(u => u.email === email);
  },

  findByIdNumber: (id_number) => {
    return db.users.find(u => u.id_number === id_number);
  },

  findById: (id) => {
    return db.users.find(u => u.id === id);
  }
};

// Credit application operations
const creditApplications = {
  create: (applicationData) => {
    const application = {
      id: db.nextApplicationId++,
      ...applicationData,
      created_at: new Date().toISOString()
    };
    db.creditApplications.push(application);
    saveDatabase();
    return application;
  },

  findByUserId: (userId) => {
    return db.creditApplications
      .filter(app => app.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  findById: (id, userId) => {
    return db.creditApplications.find(app => app.id === id && app.user_id === userId);
  },

  getLatestByUserId: (userId) => {
    const applications = db.creditApplications
      .filter(app => app.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return applications.length > 0 ? applications[0] : null;
  }
};

console.log('Database initialized successfully');

module.exports = {
  users,
  creditApplications
};
