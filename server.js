const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./database.db');

// Create tables automatically (no initial data needed)
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_name TEXT UNIQUE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        plan_id INTEGER
    )`);
});

// Add full data from UI
app.post('/add', (req, res) => {
    const { user_name, plan_name } = req.body;

    // Insert or get user
    db.get("SELECT id FROM users WHERE name = ?", [user_name], (err, user) => {

        if (!user) {
            db.run("INSERT INTO users (name) VALUES (?)", [user_name], function(err) {
                const user_id = this.lastID;
                handlePlan(user_id);
            });
        } else {
            handlePlan(user.id);
        }
    });

    function handlePlan(user_id) {
        db.get("SELECT id FROM plans WHERE plan_name = ?", [plan_name], (err, plan) => {

            if (!plan) {
                db.run("INSERT INTO plans (plan_name) VALUES (?)", [plan_name], function(err) {
                    insertSubscription(user_id, this.lastID);
                });
            } else {
                insertSubscription(user_id, plan.id);
            }
        });
    }

    function insertSubscription(user_id, plan_id) {
        db.run(
            "INSERT INTO subscriptions (user_id, plan_id) VALUES (?, ?)",
            [user_id, plan_id],
            (err) => {
                if (err) res.send("Error");
                else res.send("Saved successfully");
            }
        );
    }
});

// Get subscriptions
app.get('/subscriptions', (req, res) => {
    const query = `
        SELECT users.name AS user_name, plans.plan_name
        FROM subscriptions
        JOIN users ON users.id = subscriptions.user_id
        JOIN plans ON plans.id = subscriptions.plan_id
    `;

    db.all(query, [], (err, rows) => {
        res.json(rows);
    });
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
