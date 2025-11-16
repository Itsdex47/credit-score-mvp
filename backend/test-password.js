const bcrypt = require('bcryptjs');
const fs = require('fs');

// Read the database
const db = JSON.parse(fs.readFileSync('database.json', 'utf8'));
const user = db.users[0];

console.log('Testing password for:', user.email);
console.log('Stored hash:', user.password);

// Test the password
bcrypt.compare('demo123', user.password).then(result => {
  console.log('Password match:', result);

  // Also test creating a new hash
  bcrypt.hash('demo123', 10).then(newHash => {
    console.log('New hash for demo123:', newHash);
    bcrypt.compare('demo123', newHash).then(result2 => {
      console.log('New hash matches:', result2);
    });
  });
});
