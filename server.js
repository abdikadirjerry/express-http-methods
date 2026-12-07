
const express = require("express");

const app = express();

app.use(express.json());

// Temporary customer accounts
let customers = [
    {
        mobileNumber: "0652222222",
        securityCode: "5678",
        walletBalance: 250
    },
    {
        mobileNumber: "0653333333",
        securityCode: "5678",
        walletBalance: 150
    }
];

// Temporary payment history
let paymentHistory = [];

let paymentId = 1001;

// GET: View wallet balance
app.get("/api/wallet/:mobileNumber", (req, res) => {
    const customer = customers.find(
        user => user.mobileNumber === req.params.mobileNumber
    );

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer wallet not found"
        });
    }

    return res.status(200).json({
        success: true,
        walletBalance: customer.walletBalance
    });
});

// GET: Display all customers
app.get("/api/customers", (req, res) => {
    const publicCustomers = customers.map(
        ({ securityCode, ...customer }) => customer
    );

    return res.status(200).json({
        success: true,
        customers: publicCustomers
    });
});

// POST: Transfer money
app.post("/api/transfer", (req, res) => {
    const { sender, receiver, amount, securityCode } = req.body;

    const senderAccount = customers.find(
        user => user.mobileNumber === sender
    );

    const receiverAccount = customers.find(
        user => user.mobileNumber === receiver
    );

    if (!senderAccount || !receiverAccount) {
        return res.status(404).json({
            success: false,
            message: "Sender or receiver account not found"
        });
    }

    if (senderAccount.mobileNumber === receiverAccount.mobileNumber) {
        return res.status(400).json({
            success: false,
            message: "You cannot transfer money to your own wallet"
        });
    }

    if (senderAccount.securityCode !== securityCode) {
        return res.status(401).json({
            success: false,
            message: "Invalid security code"
        });
    }

    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid transfer amount"
        });
    }

    if (senderAccount.walletBalance < amount) {
        return res.status(400).json({
            success: false,
            message: "Your wallet has insufficient funds"
        });
    }

    senderAccount.walletBalance -= amount;
    receiverAccount.walletBalance += amount;

    paymentHistory.push({
        id: paymentId++,
        sender,
        receiver,
        amount,
        type: "TRANSFER",
        createdAt: new Date()
    });

    return res.status(200).json({
        success: true,
        message: "Transfer completed successfully",
        remainingBalance: senderAccount.walletBalance
    });
});

// POST: Add money to wallet
app.post("/api/wallet/deposit", (req, res) => {
    const { mobileNumber, amount } = req.body;

    const customer = customers.find(
        user => user.mobileNumber === mobileNumber
    );

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer wallet not found"
        });
    }

    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid deposit amount"
        });
    }

    customer.walletBalance += amount;

    paymentHistory.push({
        id: paymentId++,
        sender: "CASH_DEPOSIT",
        receiver: mobileNumber,
        amount,
        type: "DEPOSIT",
        createdAt: new Date()
    });

    return res.status(200).json({
        success: true,
        message: "Money added to wallet successfully",
        walletBalance: customer.walletBalance
    });
});

// GET: View payment history
app.get("/api/payments/:mobileNumber", (req, res) => {
    const mobileNumber = req.params.mobileNumber;

    const history = paymentHistory.filter(
        payment =>
            payment.sender === mobileNumber ||
            payment.receiver === mobileNumber
    );

    return res.status(200).json({
        success: true,
        paymentHistory: history
    });
});

// PUT: Change security code
app.put("/api/customers/:mobileNumber", (req, res) => {
    const { mobileNumber } = req.params;
    const { currentCode, updatedCode } = req.body;

    const customer = customers.find(
        user => user.mobileNumber === mobileNumber
    );

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer account not found"
        });
    }

    if (customer.securityCode !== currentCode) {
        return res.status(401).json({
            success: false,
            message: "Current security code is incorrect"
        });
    }

    if (
        typeof updatedCode !== "string" ||
        !/^\d{4}$/.test(updatedCode)
    ) {
        return res.status(400).json({
            success: false,
            message: "Security code must contain exactly 4 digits"
        });
    }

    customer.securityCode = updatedCode;

    return res.status(200).json({
        success: true,
        message: "Security code changed successfully"
    });
});

// DELETE: Close customer wallet
app.delete("/api/customers/:mobileNumber", (req, res) => {
    const { mobileNumber } = req.params;
    const { securityCode } = req.body;

    const customerIndex = customers.findIndex(
        user => user.mobileNumber === mobileNumber
    );

    if (customerIndex === -1) {
        return res.status(404).json({
            success: false,
            message: "Customer account not found"
        });
    }

    const customer = customers[customerIndex];

    if (customer.securityCode !== securityCode) {
        return res.status(401).json({
            success: false,
            message: "Incorrect security code"
        });
    }

    if (customer.walletBalance > 0) {
        return res.status(400).json({
            success: false,
            message: "Please withdraw your remaining funds before closing your wallet"
        });
    }

    customers.splice(customerIndex, 1);

    return res.status(200).json({
        success: true,
        message: "Customer wallet closed successfully"
    });
});

// Start application
app.listen(6060, () => {
    console.log("Mobile Wallet API is running on port 6060");
});
