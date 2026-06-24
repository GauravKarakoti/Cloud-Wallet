const express = require("express");
const { userModel } = require("./models");
const { Keypair, Transaction, Connection } = require("@solana/web3.js");
const jwt = require("jsonwebtoken");
const bs58 = require("bs58");
const cors = require("cors");
require("dotenv").config();

const connection = new Connection(process.env.ALCHEMY_URL); 
const app = express();
app.use(express.json());
app.use(cors());
const JWT_SECRET = process.env.JWT_SECRET;

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (e) {
        return res.status(403).json({ message: "Invalid token" });
    }
};

app.post("/api/v1/signup", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    
    const keypair = new Keypair();
    await userModel.create({
        username,
        password,
        publicKey: keypair.publicKey.toString(),
        privateKey: bs58.default.encode(keypair.secretKey) 
    });
    
    res.json({
        message: "Signup successful",
        publicKey: keypair.publicKey.toString()
    });
});

app.post("/api/v1/signin", async (req, res) => {
    const username = req.body.username;
    const password = req.body.password;
    
    const user = await userModel.findOne({
        username: username,
        password: password
    });
    
    if(user) {
        const token = jwt.sign({ id: user._id }, JWT_SECRET);
        res.json({
            token,
            publicKey: user.publicKey
        });
    } else {
        res.status(403).json({
            message: "Credentials are incorrect"
        });
    }
});

app.post("/api/v1/txn/sign", authMiddleware, async (req, res) => {
    try {
        const serializedTransaction = req.body.message;
        
        const tx = Transaction.from(Buffer.from(serializedTransaction)); 
        
        const user = await userModel.findById(req.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const privateKey = user.privateKey;
        const keypair = Keypair.fromSecretKey(bs58.default.decode(privateKey));
        
        const { blockhash } = await connection.getLatestBlockhash();
        tx.recentBlockhash = blockhash;
        tx.feePayer = keypair.publicKey;
        
        tx.sign(keypair);
        const signature = await connection.sendTransaction(tx, [keypair]);
        
        console.log("Transaction Signature:", signature);
        res.json({
            message: "Transaction sent",
            signature
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Transaction failed", error: error.message });
    }
});
// app.get("/api/v1/txn", (req, res) => {
//     res.json({
//         message: "Sign Up"
//     });
// });
app.listen(3000, () => {
    console.log("Started at 3000");
});