CREATE DATABASE IF NOT EXISTS spendwise_db;
USE spendwise_db;

CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  expense_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS expense_groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_members_group FOREIGN KEY (group_id)
    REFERENCES expense_groups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shared_expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  paid_by_member_id INT NOT NULL,
  expense_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_shared_group FOREIGN KEY (group_id)
    REFERENCES expense_groups(id) ON DELETE CASCADE,
  CONSTRAINT fk_shared_payer FOREIGN KEY (paid_by_member_id)
    REFERENCES group_members(id)
);

CREATE TABLE IF NOT EXISTS expense_splits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shared_expense_id INT NOT NULL,
  member_id INT NOT NULL,
  share_amount DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_splits_expense FOREIGN KEY (shared_expense_id)
    REFERENCES shared_expenses(id) ON DELETE CASCADE,
  CONSTRAINT fk_splits_member FOREIGN KEY (member_id)
    REFERENCES group_members(id),
  UNIQUE KEY unique_expense_member (shared_expense_id, member_id)
);
