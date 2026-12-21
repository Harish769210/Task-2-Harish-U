const express = require("express");
const cors = require("cors");
require("dotenv").config();
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 5000);

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function validAmount(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function sendServerError(res, error) {
  console.error(error);
  return res.status(500).json({ success: false, message: "An unexpected server error occurred." });
}

app.get("/", (req, res) => {
  res.json({ success: true, message: "Welcome to SpendWise Backend API", status: "running" });
});

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ success: true, message: "API and MySQL are connected." });
  } catch (error) {
    sendServerError(res, error);
  }
});

// PERSONAL EXPENSES
app.get("/api/expenses", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, title, amount, category,
       DATE_FORMAT(expense_date, '%Y-%m-%d') AS date, created_at
       FROM expenses ORDER BY expense_date DESC, id DESC`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) { sendServerError(res, error); }
});

app.get("/api/expenses/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: "A valid expense ID is required." });
    }
    const [rows] = await db.execute(
      `SELECT id, title, amount, category,
       DATE_FORMAT(expense_date, '%Y-%m-%d') AS date, created_at
       FROM expenses WHERE id = ?`, [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Expense not found." });
    res.json({ success: true, data: rows[0] });
  } catch (error) { sendServerError(res, error); }
});

app.post("/api/expenses", async (req, res) => {
  try {
    const { title, amount, category, date } = req.body;
    if (typeof title !== "string" || !title.trim() ||
        typeof category !== "string" || !category.trim() ||
        !validAmount(amount) || !validDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Provide a title, positive numeric amount, category and date in YYYY-MM-DD format."
      });
    }
    const [result] = await db.execute(
      "INSERT INTO expenses (title, amount, category, expense_date) VALUES (?, ?, ?, ?)",
      [title.trim(), amount, category.trim(), date]
    );
    res.status(201).json({
      success: true, message: "Expense added successfully.",
      data: { id: result.insertId, title: title.trim(), amount, category: category.trim(), date }
    });
  } catch (error) { sendServerError(res, error); }
});

app.put("/api/expenses/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, amount, category, date } = req.body;
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: "A valid expense ID is required." });
    }
    if (typeof title !== "string" || !title.trim() ||
        typeof category !== "string" || !category.trim() ||
        !validAmount(amount) || !validDate(date)) {
      return res.status(400).json({ success: false, message: "Provide valid title, amount, category and date." });
    }
    const [result] = await db.execute(
      "UPDATE expenses SET title = ?, amount = ?, category = ?, expense_date = ? WHERE id = ?",
      [title.trim(), amount, category.trim(), date, id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Expense not found." });
    res.json({ success: true, message: "Expense updated successfully." });
  } catch (error) { sendServerError(res, error); }
});

app.delete("/api/expenses/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: "A valid expense ID is required." });
    }
    const [result] = await db.execute("DELETE FROM expenses WHERE id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Expense not found." });
    res.json({ success: true, message: "Expense deleted successfully." });
  } catch (error) { sendServerError(res, error); }
});

// GROUPS AND MEMBERS
app.post("/api/groups", async (req, res) => {
  const { name, members } = req.body;
  if (typeof name !== "string" || !name.trim() ||
      !Array.isArray(members) || members.length < 1 ||
      members.some(m => typeof m !== "string" || !m.trim())) {
    return res.status(400).json({
      success: false,
      message: "Provide a group name and a members array containing at least one non-empty name."
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [groupResult] = await connection.execute(
      "INSERT INTO expense_groups (name) VALUES (?)", [name.trim()]
    );
    const groupId = groupResult.insertId;
    for (const member of members) {
      await connection.execute(
        "INSERT INTO group_members (group_id, name) VALUES (?, ?)",
        [groupId, member.trim()]
      );
    }
    await connection.commit();
    res.status(201).json({
      success: true, message: "Group created successfully.",
      data: { id: groupId, name: name.trim(), members: members.map(m => m.trim()) }
    });
  } catch (error) {
    await connection.rollback();
    sendServerError(res, error);
  } finally { connection.release(); }
});

app.get("/api/groups", async (req, res) => {
  try {
    const [groups] = await db.execute("SELECT id, name, created_at FROM expense_groups ORDER BY id DESC");
    for (const group of groups) {
      const [members] = await db.execute(
        "SELECT id, name FROM group_members WHERE group_id = ? ORDER BY id", [group.id]
      );
      group.members = members;
    }
    res.json({ success: true, count: groups.length, data: groups });
  } catch (error) { sendServerError(res, error); }
});

app.get("/api/groups/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Invalid group ID." });
    const [groups] = await db.execute("SELECT id, name, created_at FROM expense_groups WHERE id = ?", [id]);
    if (!groups.length) return res.status(404).json({ success: false, message: "Group not found." });
    const [members] = await db.execute("SELECT id, name FROM group_members WHERE group_id = ? ORDER BY id", [id]);
    const [expenses] = await db.execute(
      `SELECT se.id, se.title, se.amount, se.paid_by_member_id,
       gm.name AS paid_by, DATE_FORMAT(se.expense_date, '%Y-%m-%d') AS date
       FROM shared_expenses se
       JOIN group_members gm ON gm.id = se.paid_by_member_id
       WHERE se.group_id = ? ORDER BY se.id DESC`, [id]
    );
    res.json({ success: true, data: { ...groups[0], members, expenses } });
  } catch (error) { sendServerError(res, error); }
});

// Add a shared expense. The amount is split equally among all group members.
app.post("/api/groups/:id/expenses", async (req, res) => {
  const groupId = Number(req.params.id);
  const { title, amount, paidByMemberId, date } = req.body;
  if (!Number.isInteger(groupId) || groupId < 1 ||
      typeof title !== "string" || !title.trim() ||
      !validAmount(amount) || !Number.isInteger(paidByMemberId) ||
      !validDate(date)) {
    return res.status(400).json({
      success: false,
      message: "Provide valid group ID, title, positive amount, paidByMemberId and date (YYYY-MM-DD)."
    });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [groups] = await connection.execute("SELECT id FROM expense_groups WHERE id = ?", [groupId]);
    if (!groups.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Group not found." });
    }
    const [members] = await connection.execute(
      "SELECT id FROM group_members WHERE group_id = ? ORDER BY id", [groupId]
    );
    if (!members.length || !members.some(m => m.id === paidByMemberId)) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: "Payer must be a member of this group." });
    }

    const [expenseResult] = await connection.execute(
      "INSERT INTO shared_expenses (group_id, title, amount, paid_by_member_id, expense_date) VALUES (?, ?, ?, ?, ?)",
      [groupId, title.trim(), amount, paidByMemberId, date]
    );
    const expenseId = expenseResult.insertId;
    const share = Math.round((amount / members.length) * 100) / 100;
    let allocated = 0;
    for (let i = 0; i < members.length; i++) {
      const memberShare = i === members.length - 1
        ? Math.round((amount - allocated) * 100) / 100
        : share;
      allocated = Math.round((allocated + memberShare) * 100) / 100;
      await connection.execute(
        "INSERT INTO expense_splits (shared_expense_id, member_id, share_amount) VALUES (?, ?, ?)",
        [expenseId, members[i].id, memberShare]
      );
    }
    await connection.commit();
    res.status(201).json({
      success: true, message: "Shared expense added and split equally.",
      data: { id: expenseId, groupId, title: title.trim(), amount, paidByMemberId, memberCount: members.length }
    });
  } catch (error) {
    await connection.rollback();
    sendServerError(res, error);
  } finally { connection.release(); }
});

// Balance = amount paid by member - their equal share of group expenses.
app.get("/api/groups/:id/balances", async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    if (!Number.isInteger(groupId) || groupId < 1) return res.status(400).json({ success: false, message: "Invalid group ID." });
    const [groups] = await db.execute("SELECT id FROM expense_groups WHERE id = ?", [groupId]);
    if (!groups.length) return res.status(404).json({ success: false, message: "Group not found." });

    const [balances] = await db.execute(
      `SELECT gm.id AS memberId, gm.name,
       COALESCE((SELECT SUM(se.amount) FROM shared_expenses se
         WHERE se.group_id = ? AND se.paid_by_member_id = gm.id), 0) AS paid,
       COALESCE((SELECT SUM(es.share_amount) FROM expense_splits es
         JOIN shared_expenses se2 ON se2.id = es.shared_expense_id
         WHERE se2.group_id = ? AND es.member_id = gm.id), 0) AS owes
       FROM group_members gm WHERE gm.group_id = ? ORDER BY gm.id`,
      [groupId, groupId, groupId]
    );
    const data = balances.map(row => ({
      memberId: row.memberId,
      name: row.name,
      paid: Number(row.paid),
      share: Number(row.owes),
      balance: Math.round((Number(row.paid) - Number(row.owes)) * 100) / 100
    }));
    res.json({ success: true, message: "Positive balance means the member should receive money; negative means they owe money.", data });
  } catch (error) { sendServerError(res, error); }
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API route not found." });
});

async function startServer() {
  try {
    const connection = await db.getConnection();
    connection.release();
    console.log("MySQL connected successfully.");
    app.listen(PORT, () => console.log(`SpendWise API running at http://localhost:${PORT}`));
  } catch (error) {
    console.error("Could not connect to MySQL:", error.message);
    process.exit(1);
  }
}

startServer();
