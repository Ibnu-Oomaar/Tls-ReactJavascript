
const express = require("express");

const server = express();

server.use(express.json());

// Temporary accounts
let accounts = [
    {
        phone: "0630000000",
        pin: "1234",
        balance: 100
    },
    {
        phone: "0631111111",
        pin: "1234",
        balance: 50
    }
];

// Temporary transactions
let transactions = [];

let transactionId = 1;

// GET: Check account balance
server.get("/api/balance/:phone", (req, res) => {
    const account = accounts.find(
        acc => acc.phone === req.params.phone
    );

    if (!account) {
        return res.status(404).json({
            success: false,
            message: "Account not found"
        });
    }

    return res.status(200).json({
        success: true,
        balance: account.balance
    });
});

// GET: All accounts
server.get("/api/accounts", (req, res) => {
    const safeAccounts = accounts.map(({ pin, ...account }) => account);

    return res.status(200).json({
        success: true,
        accounts: safeAccounts
    });
});

// POST: Send money
server.post("/api/send", (req, res) => {
    const { from, to, amount, pin } = req.body;

    const sender = accounts.find(acc => acc.phone === from);
    const receiver = accounts.find(acc => acc.phone === to);

    if (!sender || !receiver) {
        return res.status(404).json({
            success: false,
            message: "Account not found"
        });
    }

    if (sender.phone === receiver.phone) {
        return res.status(400).json({
            success: false,
            message: "You cannot send money to yourself"
        });
    }

    if (sender.pin !== pin) {
        return res.status(401).json({
            success: false,
            message: "Incorrect PIN"
        });
    }

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid amount"
        });
    }

    if (sender.balance < amount) {
        return res.status(400).json({
            success: false,
            message: "Insufficient balance"
        });
    }

    sender.balance -= amount;
    receiver.balance += amount;

    transactions.push({
        id: transactionId++,
        from,
        to,
        amount,
        type: "TRANSFER",
        date: new Date()
    });

    return res.status(200).json({
        success: true,
        message: "Money sent successfully",
        balance: sender.balance
    });
});

// POST: Deposit money
server.post("/api/deposit", (req, res) => {
    const { phone, amount } = req.body;

    const account = accounts.find(acc => acc.phone === phone);

    if (!account) {
        return res.status(404).json({
            success: false,
            message: "Account not found"
        });
    }

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid amount"
        });
    }

    account.balance += amount;

    transactions.push({
        id: transactionId++,
        from: "CASH",
        to: phone,
        amount,
        type: "DEPOSIT",
        date: new Date()
    });

    return res.status(200).json({
        success: true,
        message: "Deposit successful",
        balance: account.balance
    });
});

// GET: Transaction history
server.get("/api/transactions/:phone", (req, res) => {
    const phone = req.params.phone;

    const history = transactions.filter(
        tx => tx.from === phone || tx.to === phone
    );

    return res.status(200).json({
        success: true,
        transactions: history
    });
});

// PUT: Update account PIN
server.put("/api/accounts/:phone", (req, res) => {
    const { phone } = req.params;
    const { oldPin, newPin } = req.body;

    const account = accounts.find(acc => acc.phone === phone);

    if (!account) {
        return res.status(404).json({
            success: false,
            message: "Account not found"
        });
    }

    if (account.pin !== oldPin) {
        return res.status(401).json({
            success: false,
            message: "Incorrect old PIN"
        });
    }

    if (typeof newPin !== "string" || !/^\d{4}$/.test(newPin)) {
        return res.status(400).json({
            success: false,
            message: "New PIN must contain exactly 4 digits"
        });
    }

    account.pin = newPin;

    return res.status(200).json({
        success: true,
        message: "PIN updated successfully"
    });
});

// DELETE: Delete account
server.delete("/api/accounts/:phone", (req, res) => {
    const { phone } = req.params;
    const { pin } = req.body;

    const accountIndex = accounts.findIndex(
        acc => acc.phone === phone
    );

    if (accountIndex === -1) {
        return res.status(404).json({
            success: false,
            message: "Account not found"
        });
    }

    const account = accounts[accountIndex];

    if (account.pin !== pin) {
        return res.status(401).json({
            success: false,
            message: "Incorrect PIN"
        });
    }

    if (account.balance > 0) {
        return res.status(400).json({
            success: false,
            message: "Withdraw your remaining balance before deleting account"
        });
    }

    accounts.splice(accountIndex, 1);

    return res.status(200).json({
        success: true,
        message: "Account deleted successfully"
    });
});

// Start server
server.listen(6060, () => {
    console.log("ZAAD-like API running on port 6060");
});
