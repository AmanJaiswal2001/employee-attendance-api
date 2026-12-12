/**
 * Creates demo users so the API can be tried right away.
 * Safe to run more than once: existing emails are skipped.
 * Usage: npm run seed
 */
const config = require('../config');
const { sequelize, Employee } = require('../models');

const findOrCreate = async (data) => {
  const existing = await Employee.findOne({ where: { email: data.email } });
  if (existing) {
    console.log(`  exists : ${data.email}`);
    return existing;
  }
  const created = await Employee.create(data);
  console.log(`  created: ${data.email} (${data.role})`);
  return created;
};

const run = async () => {
  await sequelize.authenticate();
  console.log('Seeding users...');

  await findOrCreate({
    employeeCode: 'EMP0001',
    firstName: 'System',
    lastName: 'Admin',
    email: config.admin.email,
    password: config.admin.password,
    role: 'admin',
    department: 'Administration',
    designation: 'HR Admin',
  });

  const manager = await findOrCreate({
    employeeCode: 'EMP0002',
    firstName: 'Rahul',
    lastName: 'Sharma',
    email: 'manager@company.com',
    password: 'Manager@123',
    role: 'manager',
    department: 'Engineering',
    designation: 'Engineering Manager',
  });

  await findOrCreate({
    employeeCode: 'EMP0003',
    firstName: 'Priya',
    lastName: 'Verma',
    email: 'employee@company.com',
    password: 'Employee@123',
    role: 'employee',
    department: 'Engineering',
    designation: 'Software Engineer',
    managerId: manager.id,
  });

  console.log('Done.');
  await sequelize.close();
};

run().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
